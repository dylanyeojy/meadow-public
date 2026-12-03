"""Tests for the Memory screen's endpoints (REQ_F501 to REQ_F505, CP-53, REQ_F002).

GET /memories, PATCH /memories/{id}, POST /memories/{id}/archive and
/restore, and DELETE /memories/{id}. The database is a fake that records the
query and returns fixed rows, so these tests run without Supabase.
"""

from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import clock
import main
from auth import CurrentUser, get_current_user

USER = CurrentUser(id="user-123", token="the-users-own-token")
FACT_ID = "0c6d2a1e-7b4f-4e8a-9f31-5a2b8c7d6e10"
NOW = datetime(2026, 12, 1, 9, 30, tzinfo=timezone.utc)

# A row as the database returns it, with the columns the app never sees.
ROW = {
    "id": FACT_ID,
    "user_id": USER.id,
    "fact_text": "Has a statistics exam on 21 November 2026",
    "category": "temporary",
    "status": "active",
    "created_at": "2026-11-12T13:10:00+00:00",
    "updated_at": "2026-11-12T13:10:00+00:00",
    "expires_on": "2026-11-21",
}

# What the app receives for ROW: six fields (09-api-contracts.md).
SENT = {
    "id": FACT_ID,
    "fact_text": "Has a statistics exam on 21 November 2026",
    "category": "temporary",
    "status": "active",
    "created_at": "2026-11-12T13:10:00Z",
    "updated_at": "2026-11-12T13:10:00Z",
}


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
        # table, select, update, delete, eq and order all just record and chain
        def record(*args, **kwargs):
            self.calls.append((method, args + tuple(kwargs.items())))
            return self

        return record

    def execute(self):
        return SimpleNamespace(data=self.rows)

    def sent(self, method):
        """The arguments of the first call to `method`, such as what update() was given."""
        return next(args for name, args in self.calls if name == method)


def use_rows(monkeypatch, rows):
    fake = FakeDatabase(rows)
    monkeypatch.setattr(main, "user_db", fake.connect)
    monkeypatch.setattr(clock, "now", lambda: NOW)
    return fake


@pytest.fixture
def client():
    main.app.dependency_overrides[get_current_user] = lambda: USER
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


# GET /memories


def test_req_f501_list_returns_active_and_historical_facts(monkeypatch, client):
    old = {**ROW, "id": "second", "status": "historical"}
    use_rows(monkeypatch, [ROW, old])

    response = client.get("/memories")

    assert response.status_code == 200
    assert response.json() == [SENT, {**SENT, "id": "second", "status": "historical"}]


def test_req_f002_list_uses_the_users_token_and_id_newest_first(monkeypatch, client):
    fake = use_rows(monkeypatch, [])
    client.get("/memories")
    assert fake.tokens == [USER.token]
    assert ("table", ("memories",)) in fake.calls
    assert ("eq", ("user_id", USER.id)) in fake.calls
    assert ("order", ("created_at", ("desc", True))) in fake.calls
    # No status filter: both tabs come back in one request
    assert ("eq", ("status", "active")) not in fake.calls


def test_list_never_sends_expires_on_or_user_id(monkeypatch, client):
    use_rows(monkeypatch, [ROW])
    body = client.get("/memories").text
    assert "expires_on" not in body
    assert "user_id" not in body


def test_an_empty_memory_is_an_empty_list(monkeypatch, client):
    use_rows(monkeypatch, [])
    assert client.get("/memories").json() == []


# PATCH /memories/{id}


def test_req_f502_edit_saves_the_users_text(monkeypatch, client):
    edited = {**ROW, "fact_text": "Has a statistics exam on 28 November 2026"}
    fake = use_rows(monkeypatch, [edited])

    response = client.patch(
        f"/memories/{FACT_ID}",
        json={"fact_text": "  Has a statistics exam on 28 November 2026  "},
    )

    assert response.status_code == 200
    assert response.json()["fact_text"] == "Has a statistics exam on 28 November 2026"
    (changes,) = fake.sent("update")
    assert changes["fact_text"] == "Has a statistics exam on 28 November 2026"  # trimmed


def test_cp48_edit_moves_updated_at_and_clears_expires_on(monkeypatch, client):
    fake = use_rows(monkeypatch, [ROW])
    client.patch(f"/memories/{FACT_ID}", json={"fact_text": "Exam moved"})
    (changes,) = fake.sent("update")
    assert changes["updated_at"] == NOW.isoformat()
    assert changes["expires_on"] is None


def test_req_f502_edit_can_change_the_category(monkeypatch, client):
    fake = use_rows(monkeypatch, [{**ROW, "category": "durable"}])
    response = client.patch(f"/memories/{FACT_ID}", json={"category": "durable"})
    assert response.status_code == 200
    (changes,) = fake.sent("update")
    assert changes["category"] == "durable"
    assert "fact_text" not in changes
    # A durable fact can never carry a date (the expires_on check in the schema)
    assert changes["expires_on"] is None


def test_req_f002_edit_touches_only_the_users_active_fact(monkeypatch, client):
    fake = use_rows(monkeypatch, [ROW])
    client.patch(f"/memories/{FACT_ID}", json={"fact_text": "Exam moved"})
    assert fake.tokens == [USER.token]
    assert ("eq", ("id", FACT_ID)) in fake.calls
    assert ("eq", ("user_id", USER.id)) in fake.calls
    assert ("eq", ("status", "active")) in fake.calls


@pytest.mark.parametrize(
    "body",
    [
        {"fact_text": ""},
        {"fact_text": "   "},
        {"category": "forever"},
        {},
        {"fact_text": None},
    ],
)
def test_req_f502_a_blank_or_unknown_edit_is_rejected(monkeypatch, client, body):
    fake = use_rows(monkeypatch, [ROW])
    assert client.patch(f"/memories/{FACT_ID}", json=body).status_code == 422
    assert "update" not in [method for method, _ in fake.calls]


def test_edit_of_a_missing_historical_or_someone_elses_fact_is_404(monkeypatch, client):
    use_rows(monkeypatch, [])  # what the status filter or RLS leaves
    response = client.patch(f"/memories/{FACT_ID}", json={"fact_text": "Anything"})
    assert response.status_code == 404


# POST /memories/{id}/archive


def test_cp53_archive_changes_only_the_status(monkeypatch, client):
    fake = use_rows(monkeypatch, [{**ROW, "status": "historical"}])

    response = client.post(f"/memories/{FACT_ID}/archive")

    assert response.status_code == 200
    assert response.json()["status"] == "historical"
    # updated_at stays as it was, as on the automatic archive (CP-48)
    assert fake.sent("update") == ({"status": "historical"},)
    assert ("eq", ("status", "active")) in fake.calls
    assert ("eq", ("user_id", USER.id)) in fake.calls


def test_archive_of_a_fact_that_is_not_active_is_404(monkeypatch, client):
    use_rows(monkeypatch, [])
    assert client.post(f"/memories/{FACT_ID}/archive").status_code == 404


# POST /memories/{id}/restore


def test_req_f505_restore_brings_a_historical_fact_back(monkeypatch, client):
    fake = use_rows(monkeypatch, [ROW])

    response = client.post(f"/memories/{FACT_ID}/restore")

    assert response.status_code == 200
    assert response.json()["status"] == "active"
    assert ("eq", ("status", "historical")) in fake.calls
    assert ("eq", ("user_id", USER.id)) in fake.calls


def test_cp48_restore_moves_updated_at_and_clears_expires_on(monkeypatch, client):
    # Otherwise a past-dated fact would be archived again by the next check-in
    fake = use_rows(monkeypatch, [ROW])
    client.post(f"/memories/{FACT_ID}/restore")
    assert fake.sent("update") == (
        {"status": "active", "updated_at": NOW.isoformat(), "expires_on": None},
    )


def test_restore_of_a_fact_that_is_not_historical_is_404(monkeypatch, client):
    use_rows(monkeypatch, [])
    assert client.post(f"/memories/{FACT_ID}/restore").status_code == 404


# DELETE /memories/{id}


def test_cp53_delete_removes_a_historical_fact(monkeypatch, client):
    fake = use_rows(monkeypatch, [{**ROW, "status": "historical"}])

    response = client.delete(f"/memories/{FACT_ID}")

    assert response.status_code == 204
    assert response.content == b""
    assert fake.tokens == [USER.token]
    assert ("delete", ()) in fake.calls
    assert ("eq", ("id", FACT_ID)) in fake.calls
    assert ("eq", ("user_id", USER.id)) in fake.calls
    assert ("eq", ("status", "historical")) in fake.calls


def test_cp53_an_active_fact_cannot_be_deleted(monkeypatch, client):
    use_rows(monkeypatch, [])  # the status filter matches nothing
    assert client.delete(f"/memories/{FACT_ID}").status_code == 404


# Every endpoint with an id


@pytest.mark.parametrize(
    "method, path",
    [
        ("patch", "/memories/not-an-id"),
        ("post", "/memories/not-an-id/archive"),
        ("post", "/memories/not-an-id/restore"),
        ("delete", "/memories/not-an-id"),
    ],
)
def test_the_id_must_be_a_uuid(monkeypatch, client, method, path):
    use_rows(monkeypatch, [ROW])
    kwargs = {"json": {"fact_text": "Anything"}} if method == "patch" else {}
    assert getattr(client, method)(path, **kwargs).status_code == 422
