"""Tests for the user's own LLM key: encryption, get_api_key, PUT and DELETE /profile/api-key (LLM-9, NF002, DATA-10, REQ_F405).

The database is a fake that records the query and returns fixed rows, so these
tests run without Supabase. conftest.py sets a throwaway encryption key.
"""

from types import SimpleNamespace

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

import api_key
import main
from api_key import decrypt_key, encrypt_key, get_api_key
from auth import CurrentUser, get_current_user

USER = CurrentUser(id="user-123", token="the-users-own-token")
KEY = "sk-proj-abc123DEF456ghi789"


class FakeDatabase:
    """Returns `rows` for any query, and records the token and every call made."""

    def __init__(self, rows):
        self.rows = rows
        self.tokens = []
        self.calls = []  # (method, args)

    def connect(self, token):
        self.tokens.append(token)
        return self

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def __getattr__(self, method):
        def record(*args, **kwargs):
            self.calls.append((method, args + tuple(kwargs.items())))
            return self

        return record

    def execute(self):
        return SimpleNamespace(data=self.rows)

    def sent(self, method):
        """The arguments of the first call to `method`, such as what update() was given."""
        return next(args for name, args in self.calls if name == method)


@pytest.fixture
def client():
    main.app.dependency_overrides[get_current_user] = lambda: USER
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


# Encryption


def test_nf002_a_key_is_never_stored_as_plain_text():
    stored = encrypt_key(KEY)
    assert KEY not in stored
    assert stored != encrypt_key(KEY)  # a fresh random value each time


def test_an_encrypted_key_decrypts_to_the_same_key():
    assert decrypt_key(encrypt_key(KEY)) == KEY


def test_a_value_written_under_another_encryption_key_is_no_key(monkeypatch):
    stored = encrypt_key(KEY)
    monkeypatch.setenv("KEY_ENCRYPTION_KEY", Fernet.generate_key().decode())
    assert decrypt_key(stored) is None


def test_an_altered_value_is_no_key():
    stored = encrypt_key(KEY)
    altered = stored[:-4] + ("AAAA" if not stored.endswith("AAAA") else "BBBB")
    assert decrypt_key(altered) is None


# get_api_key


def test_llm9_get_api_key_returns_the_users_own_key(monkeypatch):
    fake = FakeDatabase([{"encrypted_api_key": encrypt_key(KEY)}])
    monkeypatch.setattr(api_key, "user_db", fake.connect)

    assert get_api_key(USER) == KEY
    assert fake.tokens == [USER.token]
    assert ("eq", ("user_id", USER.id)) in fake.calls


@pytest.mark.parametrize("rows", [[{"encrypted_api_key": None}], []])
def test_req_f405_no_stored_key_or_no_profile_means_no_key(monkeypatch, rows):
    monkeypatch.setattr(api_key, "user_db", FakeDatabase(rows).connect)
    assert get_api_key(USER) is None


# PUT /profile/api-key


def test_nf002_put_stores_the_key_encrypted(monkeypatch, client):
    fake = FakeDatabase([{"user_id": USER.id}])
    monkeypatch.setattr(main, "user_db", fake.connect)

    response = client.put("/profile/api-key", json={"api_key": f"  {KEY}  "})

    assert response.status_code == 200
    assert response.json() == {"has_api_key": True}
    (changes,) = fake.sent("update")
    assert KEY not in changes["encrypted_api_key"]
    assert decrypt_key(changes["encrypted_api_key"]) == KEY  # trimmed first
    assert fake.tokens == [USER.token]
    assert ("eq", ("user_id", USER.id)) in fake.calls


def test_data10_put_never_sends_the_key_back(monkeypatch, client):
    stored = encrypt_key(KEY)
    # Even though the database returns the updated row with the encrypted value
    monkeypatch.setattr(
        main, "user_db", FakeDatabase([{"encrypted_api_key": stored}]).connect
    )
    body = client.put("/profile/api-key", json={"api_key": KEY}).text
    assert KEY not in body
    assert stored not in body


@pytest.mark.parametrize("bad", ["", "   ", "sk-has a space", "x" * 513])
def test_put_rejects_what_is_not_a_key_without_echoing_it(monkeypatch, client, bad):
    fake = FakeDatabase([{"user_id": USER.id}])
    monkeypatch.setattr(main, "user_db", fake.connect)

    response = client.put("/profile/api-key", json={"api_key": bad})

    assert response.status_code == 422
    if bad.strip():
        assert bad not in response.text
    assert "update" not in [method for method, _ in fake.calls]


def test_put_without_a_profile_is_404(monkeypatch, client):
    monkeypatch.setattr(main, "user_db", FakeDatabase([]).connect)
    assert client.put("/profile/api-key", json={"api_key": KEY}).status_code == 404


# DELETE /profile/api-key


def test_req_f405_delete_removes_the_stored_key(monkeypatch, client):
    fake = FakeDatabase([{"user_id": USER.id}])
    monkeypatch.setattr(main, "user_db", fake.connect)

    response = client.delete("/profile/api-key")

    assert response.status_code == 200
    assert response.json() == {"has_api_key": False}
    assert fake.sent("update") == ({"encrypted_api_key": None},)
    assert ("eq", ("user_id", USER.id)) in fake.calls


def test_delete_without_a_profile_is_404(monkeypatch, client):
    monkeypatch.setattr(main, "user_db", FakeDatabase([]).connect)
    assert client.delete("/profile/api-key").status_code == 404
