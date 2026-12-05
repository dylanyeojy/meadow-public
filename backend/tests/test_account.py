"""Tests for DELETE /account (§3.3.9, F008, NF002, REQ_F001).

Supabase's admin API is replaced by a fake that records what it was asked to
delete, so no real account is touched.
"""

import pytest
from fastapi.testclient import TestClient

import main
from auth import CurrentUser, get_current_user

USER = CurrentUser(id="user-123", token="the-users-own-token")


class FakeAdmin:
    """Records each user id it is asked to delete, or fails if told to."""

    def __init__(self, fail=False):
        self.fail = fail
        self.deleted = []

    def delete_user(self, user_id):
        if self.fail:
            raise RuntimeError("Supabase is unreachable")
        self.deleted.append(user_id)


@pytest.fixture
def client():
    main.app.dependency_overrides[get_current_user] = lambda: USER
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


def use_admin(monkeypatch, admin):
    monkeypatch.setattr(main, "admin_auth", lambda: admin)
    return admin


def test_f008_deletes_the_signed_in_users_account(monkeypatch, client):
    admin = use_admin(monkeypatch, FakeAdmin())

    response = client.delete("/account")

    assert response.status_code == 204
    assert response.content == b""
    assert admin.deleted == [USER.id]


def test_nf002_only_the_tokens_own_account_can_be_deleted(monkeypatch, client):
    # The id comes from the checked token; anything in the request is ignored
    admin = use_admin(monkeypatch, FakeAdmin())

    client.request("DELETE", "/account", json={"user_id": "someone-else"})

    assert admin.deleted == [USER.id]


def test_a_failed_deletion_is_502_and_says_so(monkeypatch, client):
    use_admin(monkeypatch, FakeAdmin(fail=True))

    response = client.delete("/account")

    assert response.status_code == 502


def test_req_f001_no_token_cannot_delete_anything(monkeypatch):
    # No dependency override here: the real token check runs.
    admin = use_admin(monkeypatch, FakeAdmin())

    response = TestClient(main.app).delete("/account")

    assert response.status_code == 401
    assert admin.deleted == []
