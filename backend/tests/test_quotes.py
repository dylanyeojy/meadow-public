"""Tests for the quote endpoints and the starter quotes (PR-9, PR-10, CP-71, REQ_F002).

The database is a fake that records the query and returns fixed rows, so these
tests run without Supabase.
"""

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import main
from auth import CurrentUser, get_current_user
from quotes import STARTER_QUOTES

USER = CurrentUser(id="user-123", token="the-users-own-token")
QUOTE_ID = "8f2c1d4a-5b6e-4f70-9a81-2c3d4e5f6a7b"
ROW = {"id": QUOTE_ID, "user_id": USER.id, "quote_text": "Rest is productive too."}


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
        return [args for name, args in self.calls if name == method]


@pytest.fixture
def client():
    main.app.dependency_overrides[get_current_user] = lambda: USER
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


def use_rows(monkeypatch, rows):
    fake = FakeDatabase(rows)
    monkeypatch.setattr(main, "user_db", fake.connect)
    return fake


# The starter quotes


def test_cp71_there_are_five_starters_each_with_its_author():
    assert len(STARTER_QUOTES) == 5
    for text in STARTER_QUOTES:
        quote, author = text.rsplit(" - ", 1)
        assert quote.strip() and author.strip()
        assert "—" not in text  # no em dashes


def test_cp71_a_new_profile_starts_with_the_five_in_order():
    fake = FakeDatabase([])

    main.seed_starter_quotes(fake, USER)

    ((rows,),) = fake.sent("insert")
    assert [row["quote_text"] for row in rows] == STARTER_QUOTES
    assert {row["user_id"] for row in rows} == {USER.id}
    times = [row["created_at"] for row in rows]
    assert times == sorted(times) and len(set(times)) == 5  # listed in this order


def test_cp71_a_failed_seed_does_not_fail_the_profile_save():
    class Failing(FakeDatabase):
        def execute(self):
            raise RuntimeError("Supabase is unreachable")

    main.seed_starter_quotes(Failing([]), USER)  # logged, not raised


# GET /quotes


def test_pr9_lists_the_users_quotes_in_the_order_added(monkeypatch, client):
    fake = use_rows(monkeypatch, [ROW])

    quotes = client.get("/quotes").json()

    assert quotes == [{"id": QUOTE_ID, "quote_text": "Rest is productive too."}]
    assert fake.tokens == [USER.token]
    assert ("eq", ("user_id", USER.id)) in fake.calls
    assert ("order", ("created_at",)) in fake.calls


def test_pr9_a_user_who_removed_every_quote_has_none(monkeypatch, client):
    use_rows(monkeypatch, [])
    assert client.get("/quotes").json() == []


# POST /quotes


def test_pr10_add_saves_the_trimmed_quote_for_this_user(monkeypatch, client):
    fake = use_rows(monkeypatch, [ROW])

    response = client.post("/quotes", json={"quote_text": "  Rest is productive too.  "})

    assert response.status_code == 200
    assert fake.sent("insert") == [
        ({"user_id": USER.id, "quote_text": "Rest is productive too."},)
    ]


@pytest.mark.parametrize("text", ["", "   ", "x" * 301])
def test_a_blank_or_overlong_quote_is_rejected(monkeypatch, client, text):
    fake = use_rows(monkeypatch, [ROW])
    assert client.post("/quotes", json={"quote_text": text}).status_code == 422
    assert fake.sent("insert") == []


# PATCH and DELETE /quotes/{id}


def test_pr10_a_starter_quote_can_be_edited_like_any_other(monkeypatch, client):
    edited = "The best way out is always through."
    fake = use_rows(monkeypatch, [{**ROW, "quote_text": edited}])

    response = client.patch(f"/quotes/{QUOTE_ID}", json={"quote_text": edited})

    assert response.json()["quote_text"] == edited
    assert fake.sent("update") == [({"quote_text": edited},)]
    assert ("eq", ("id", QUOTE_ID)) in fake.calls
    assert ("eq", ("user_id", USER.id)) in fake.calls


def test_pr10_delete_removes_the_users_own_quote(monkeypatch, client):
    fake = use_rows(monkeypatch, [ROW])

    response = client.delete(f"/quotes/{QUOTE_ID}")

    assert response.status_code == 204
    assert ("eq", ("user_id", USER.id)) in fake.calls


@pytest.mark.parametrize("method", ["patch", "delete"])
def test_req_f002_a_missing_or_someone_elses_quote_is_404(monkeypatch, client, method):
    use_rows(monkeypatch, [])
    kwargs = {"json": {"quote_text": "Anything"}} if method == "patch" else {}
    assert getattr(client, method)(f"/quotes/{QUOTE_ID}", **kwargs).status_code == 404


@pytest.mark.parametrize("method", ["patch", "delete"])
def test_the_id_must_be_a_uuid(monkeypatch, client, method):
    fake = use_rows(monkeypatch, [ROW])
    kwargs = {"json": {"quote_text": "Anything"}} if method == "patch" else {}
    assert getattr(client, method)("/quotes/not-an-id", **kwargs).status_code == 422
    assert fake.calls == []
