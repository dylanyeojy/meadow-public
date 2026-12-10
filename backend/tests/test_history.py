"""Tests for GET /check-ins, GET /check-ins/{id} and DELETE /check-ins/{id} (F006, REQ_F002, REQ_F312, REQ_F403, REQ_F405).

The database is a fake that records the query and returns fixed rows, so these
tests run without Supabase.
"""

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import main
from auth import CurrentUser, get_current_user
from main import stored_display

USER = CurrentUser(id="user-123", token="the-users-own-token")
ENTRY_ID = "6b1f0a52-3c1e-4f7a-9a55-2d4f0c9e1b77"

ROW = {
    "id": ENTRY_ID,
    "created_at": "2026-11-25T10:00:00+00:00",
    "mood": 2,
    "sleep_quality": 3,
    "anxiety": 1,
    "social_connectedness": 4,
    "llm_response": "That sounds like a heavy week.",
    "journal_text": "Group chat is still silent and the exam is close.",
    "route": "heightened",
    # Stored, but never sent to the app
    "classification_label": "Depression",
    "class_probabilities": {"Normal": 0.2, "Anxiety": 0.1, "Depression": 0.6, "Suicidal": 0.1},
    "distress_score": 3.5,
}

# Anything here in a response body would leak the classifier's view (CLAUDE.md safety rules).
NEVER_SENT = ["classification_label", "class_probabilities", "distress_score", "route", "Depression"]


class FakeDatabase:
    """Returns `rows` for any query, and records the token and every filter applied."""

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

    def table(self, name):
        self.calls.append(("table", (name,)))
        return self

    def __getattr__(self, method):
        # select, eq, gte, lt and order all just record and chain
        def record(*args, **kwargs):
            self.calls.append((method, args + tuple(kwargs.items())))
            return self

        return record

    def execute(self):
        return SimpleNamespace(data=self.rows)


def use_rows(monkeypatch, rows):
    fake = FakeDatabase(rows)
    monkeypatch.setattr(main, "user_db", fake.connect)
    return fake


@pytest.fixture
def client():
    main.app.dependency_overrides[get_current_user] = lambda: USER
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


# GET /check-ins


def test_f006_list_returns_raw_ratings_and_has_response(monkeypatch, client):
    no_reply = {**ROW, "id": "second", "llm_response": None}
    use_rows(monkeypatch, [ROW, no_reply])

    response = client.get("/check-ins")

    assert response.status_code == 200
    assert response.json() == [
        {
            "id": ENTRY_ID,
            "created_at": "2026-11-25T10:00:00Z",
            "mood": 2,
            "sleep_quality": 3,
            "anxiety": 1,
            "social_connectedness": 4,
            "has_response": True,
        },
        {
            "id": "second",
            "created_at": "2026-11-25T10:00:00Z",
            "mood": 2,
            "sleep_quality": 3,
            "anxiety": 1,
            "social_connectedness": 4,
            "has_response": False,
        },
    ]


def test_req_f002_list_uses_the_users_token_and_id(monkeypatch, client):
    fake = use_rows(monkeypatch, [])
    client.get("/check-ins")
    assert fake.tokens == [USER.token]
    assert ("eq", ("user_id", USER.id)) in fake.calls
    assert ("order", ("created_at", ("desc", True))) in fake.calls


def test_f006_month_window_is_in_malaysia_time_with_both_days_included(monkeypatch, client):
    fake = use_rows(monkeypatch, [])
    client.get("/check-ins?from=2026-11-01&to=2026-11-30")
    assert ("gte", ("created_at", "2026-11-01T00:00:00+08:00")) in fake.calls
    assert ("lt", ("created_at", "2026-12-01T00:00:00+08:00")) in fake.calls


def test_f006_no_window_means_no_date_filter(monkeypatch, client):
    fake = use_rows(monkeypatch, [])
    client.get("/check-ins")
    methods = [method for method, _ in fake.calls]
    assert "gte" not in methods and "lt" not in methods


def test_f006_a_bad_date_is_rejected(monkeypatch, client):
    use_rows(monkeypatch, [])
    assert client.get("/check-ins?from=November").status_code == 422


# GET /check-ins/{id}


def test_f006_detail_returns_the_entry_and_its_display(monkeypatch, client):
    use_rows(monkeypatch, [ROW])

    response = client.get(f"/check-ins/{ENTRY_ID}")

    assert response.status_code == 200
    assert response.json() == {
        "id": ENTRY_ID,
        "created_at": "2026-11-25T10:00:00Z",
        "mood": 2,
        "sleep_quality": 3,
        "anxiety": 1,
        "social_connectedness": 4,
        "journal_text": "Group chat is still silent and the exam is close.",
        "display": {
            "kind": "response_gentle",
            "body": "That sounds like a heavy week.",
            "hotlines": None,
            "retryable": False,
        },
    }


def test_req_f002_detail_uses_the_users_token_and_id(monkeypatch, client):
    fake = use_rows(monkeypatch, [ROW])
    client.get(f"/check-ins/{ENTRY_ID}")
    assert fake.tokens == [USER.token]
    assert ("eq", ("id", ENTRY_ID)) in fake.calls
    assert ("eq", ("user_id", USER.id)) in fake.calls


def test_req_f002_missing_or_someone_elses_entry_is_404(monkeypatch, client):
    use_rows(monkeypatch, [])  # what RLS returns for another user's row
    assert client.get(f"/check-ins/{ENTRY_ID}").status_code == 404


def test_detail_id_must_be_a_uuid(monkeypatch, client):
    use_rows(monkeypatch, [ROW])
    assert client.get("/check-ins/not-an-id").status_code == 422


@pytest.mark.parametrize("path", ["/check-ins", f"/check-ins/{ENTRY_ID}"])
def test_no_label_score_or_route_reaches_the_app(monkeypatch, client, path):
    use_rows(monkeypatch, [ROW])
    body = client.get(path).text
    for word in NEVER_SENT:
        assert word not in body


# stored_display: how a saved entry reopens


HOTLINES = [hotline.model_dump() for hotline in main.CRISIS_HOTLINES]


@pytest.mark.parametrize(
    "route, reply, expected",
    [
        ("standard", "Reply.", {"kind": "response", "body": "Reply.", "retryable": False}),
        ("heightened", "Reply.", {"kind": "response_gentle", "body": "Reply.", "retryable": False}),
        ("standard", None, {"kind": "generation_failed", "body": None, "retryable": True}),
        ("heightened", None, {"kind": "supportive_fallback", "body": None, "retryable": True}),
        (None, None, {"kind": "classification_unavailable", "body": None, "retryable": True}),
    ],
    ids=["standard", "heightened", "standard_no_reply", "heightened_no_reply", "never_routed"],
)
def test_req_f312_stored_display_reopens_as_on_the_day(route, reply, expected):
    display = stored_display(route, reply).model_dump()
    assert display == {**expected, "hotlines": None}


def test_req_f403_a_crisis_entry_always_carries_the_hotlines():
    with_reply = stored_display("crisis", "Reply.").model_dump()
    assert with_reply == {"kind": "crisis", "body": "Reply.", "hotlines": HOTLINES, "retryable": False}


def test_req_f405_a_crisis_entry_with_no_reply_is_the_static_layout_and_retryable():
    no_reply = stored_display("crisis", None).model_dump()
    assert no_reply == {"kind": "crisis", "body": None, "hotlines": HOTLINES, "retryable": True}


# DELETE /check-ins/{id}


def test_delete_removes_the_users_own_entry(monkeypatch, client):
    fake = use_rows(monkeypatch, [ROW])  # the deleted row comes back

    response = client.delete(f"/check-ins/{ENTRY_ID}")

    assert response.status_code == 204
    assert response.content == b""
    assert fake.tokens == [USER.token]
    assert ("delete", ()) in fake.calls
    assert ("eq", ("id", ENTRY_ID)) in fake.calls
    assert ("eq", ("user_id", USER.id)) in fake.calls


def test_req_f002_deleting_a_missing_or_someone_elses_entry_is_404(monkeypatch, client):
    use_rows(monkeypatch, [])  # RLS deletes nothing of another user's
    assert client.delete(f"/check-ins/{ENTRY_ID}").status_code == 404


def test_delete_id_must_be_a_uuid(monkeypatch, client):
    use_rows(monkeypatch, [ROW])
    assert client.delete("/check-ins/not-an-id").status_code == 422


# ---------------------------------------------------------------------------
# GET /check-ins/today, for Home and the centre button (one check-in a day).
# ---------------------------------------------------------------------------


def test_daily_limit_today_returns_the_id_of_todays_entry(monkeypatch, client):
    use_rows(monkeypatch, [{"id": ENTRY_ID}])
    response = client.get("/check-ins/today")
    assert response.status_code == 200
    assert response.json() == {"id": ENTRY_ID}  # the id and nothing else


def test_daily_limit_today_is_null_with_no_entry(monkeypatch, client):
    use_rows(monkeypatch, [])
    assert client.get("/check-ins/today").json() == {"id": None}


def test_req_f002_today_uses_the_users_token_and_id(monkeypatch, client):
    fake = use_rows(monkeypatch, [])
    client.get("/check-ins/today")
    assert fake.tokens == [USER.token]
    assert ("eq", ("user_id", USER.id)) in fake.calls
