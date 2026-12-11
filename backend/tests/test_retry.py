"""Tests for POST /check-ins/{id}/retry (REQ_F312, REQ_F308, REQ_F311, REQ_F405, REQ_F002).

The retry shares run_pipeline with POST /check-ins, whose branches are covered
in test_check_ins.py. These tests check what is particular to the retry: it
starts from the stored entry, refuses an entry that already has a response,
and still schedules the memory update.
"""

from datetime import date, datetime, timezone
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import clock
import main
from auth import CurrentUser, get_current_user
from llm_client import Reply

USER = CurrentUser(id="user-123", token="the-users-own-token")
ENTRY_ID = "6b1f0a52-3c1e-4f7a-9a55-2d4f0c9e1b77"
JOURNAL = "Group chat is still silent and the exam is close, so I barely slept."
REPLY = "That sounds like a lot to carry into an exam week."

STORED = {
    "id": ENTRY_ID,
    "created_at": "2026-11-25T17:00:00+00:00",  # 26 November in Malaysia
    "mood": 4,
    "sleep_quality": 4,
    "anxiety": 4,
    "social_connectedness": 4,
    "journal_text": JOURNAL,
    "template_used": None,
    "llm_response": None,
}

NORMAL_CLEAR = {"Normal": 0.9, "Anxiety": 0.04, "Depression": 0.04, "Suicidal": 0.02}
SUICIDAL_TOP = {"Normal": 0.1, "Anxiety": 0.1, "Depression": 0.1, "Suicidal": 0.7}


class FakeDatabase:
    """Returns the stored row for every query, and records the token and each call."""

    def __init__(self, row):
        self.row = row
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
        # table, select, eq and update all just record and chain
        def record(*args, **kwargs):
            self.calls.append((method, args))
            return self

        return record

    def execute(self):
        return SimpleNamespace(data=[self.row] if self.row else [])

    def updates(self):
        return [args[0] for method, args in self.calls if method == "update"]


@pytest.fixture
def client():
    main.app.dependency_overrides[get_current_user] = lambda: USER
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


@pytest.fixture
def pipeline(monkeypatch):
    """Fakes for everything the pipeline calls. Returns what each one was sent."""
    sent = SimpleNamespace(classified=[], generated=[], memory=[])

    def fake_classify(text):
        sent.classified.append(text)
        return sent.probabilities

    def fake_generate(api_key, system_prompt, user_message):
        sent.generated.append(user_message)
        return REPLY

    sent.probabilities = NORMAL_CLEAR
    monkeypatch.setattr(main, "classify", fake_classify)
    monkeypatch.setattr(main, "get_api_key", lambda user: "sk-test")
    monkeypatch.setattr(main, "generate", fake_generate)
    monkeypatch.setattr(
        main, "generate_reply", lambda *args: Reply(text=fake_generate(*args))
    )
    monkeypatch.setattr(main, "load_memory_block", lambda user: "Nothing recorded yet.")
    monkeypatch.setattr(main, "update_memory", lambda *args: sent.memory.append(args))
    return sent


def use_row(monkeypatch, row):
    fake = FakeDatabase(row)
    monkeypatch.setattr(main, "user_db", fake.connect)
    return fake


def test_req_f312_retry_runs_the_pipeline_from_the_stored_entry(monkeypatch, client, pipeline):
    database = use_row(monkeypatch, STORED)

    response = client.post(f"/check-ins/{ENTRY_ID}/retry")

    assert response.status_code == 200
    assert response.json()["check_in_id"] == ENTRY_ID
    assert response.json()["outcome"] == "complete"
    assert response.json()["display"] == {
        "kind": "response",
        "body": REPLY,
        "hotlines": None,
        "retryable": False,
    }
    assert pipeline.classified == [JOURNAL]
    assert "Written on Thursday 26 November 2026." in pipeline.generated[0]  # the entry's own day
    assert {"llm_response": REPLY} in database.updates()


def test_req_f312_retry_reclassifies_and_saves_a_fresh_route(monkeypatch, client, pipeline):
    database = use_row(monkeypatch, STORED)
    client.post(f"/check-ins/{ENTRY_ID}/retry")
    saved = database.updates()[0]
    assert saved["route"] == "standard"
    assert saved["class_probabilities"] == NORMAL_CLEAR


def test_req_f308_retry_schedules_the_memory_update(monkeypatch, client, pipeline):
    use_row(monkeypatch, STORED)
    client.post(f"/check-ins/{ENTRY_ID}/retry")
    assert pipeline.memory == [(USER, "sk-test", JOURNAL, REPLY, date(2026, 11, 26))]


def test_req_f312_retry_can_come_back_as_crisis(monkeypatch, client, pipeline):
    use_row(monkeypatch, STORED)
    pipeline.probabilities = SUICIDAL_TOP

    display = client.post(f"/check-ins/{ENTRY_ID}/retry").json()["display"]

    assert display["kind"] == "crisis"
    assert display["body"] == REPLY
    assert len(display["hotlines"]) == 2


def test_req_f405_keyless_crisis_retry_is_the_static_layout(monkeypatch, client, pipeline):
    use_row(monkeypatch, STORED)
    pipeline.probabilities = SUICIDAL_TOP
    monkeypatch.setattr(main, "get_api_key", lambda user: None)

    result = client.post(f"/check-ins/{ENTRY_ID}/retry").json()

    assert result["outcome"] == "no_response"
    assert result["display"]["kind"] == "crisis"
    assert result["display"]["body"] is None
    assert result["display"]["retryable"] is True
    assert pipeline.memory == []


def test_req_f311_classifier_still_down_is_retryable_again(monkeypatch, client, pipeline):
    database = use_row(monkeypatch, STORED)
    pipeline.probabilities = None

    result = client.post(f"/check-ins/{ENTRY_ID}/retry").json()

    assert result["display"] == {
        "kind": "classification_unavailable",
        "body": None,
        "hotlines": None,
        "retryable": True,
    }
    assert database.updates() == []
    assert pipeline.memory == []


def test_req_f312_an_entry_with_a_response_is_409_and_not_regenerated(monkeypatch, client, pipeline):
    database = use_row(monkeypatch, {**STORED, "llm_response": "Already written."})

    response = client.post(f"/check-ins/{ENTRY_ID}/retry")

    assert response.status_code == 409
    assert pipeline.classified == []
    assert pipeline.generated == []
    assert database.updates() == []


def test_req_f002_missing_or_someone_elses_entry_is_404(monkeypatch, client, pipeline):
    use_row(monkeypatch, None)  # what RLS returns for another user's row
    assert client.post(f"/check-ins/{ENTRY_ID}/retry").status_code == 404
    assert pipeline.classified == []


def test_req_f002_retry_reads_with_the_users_token_and_id(monkeypatch, client, pipeline):
    database = use_row(monkeypatch, STORED)
    client.post(f"/check-ins/{ENTRY_ID}/retry")
    assert set(database.tokens) == {USER.token}
    assert ("eq", ("id", ENTRY_ID)) in database.calls
    assert ("eq", ("user_id", USER.id)) in database.calls


def test_retry_id_must_be_a_uuid(monkeypatch, client, pipeline):
    use_row(monkeypatch, STORED)
    assert client.post("/check-ins/not-an-id/retry").status_code == 422


def test_daily_limit_does_not_block_a_retry_of_todays_entry(monkeypatch, client, pipeline):
    # STORED is today's check-in (26 November in Malaysia); generating its
    # response is not a new check-in, so the one-a-day rule never applies
    monkeypatch.setattr(clock, "now", lambda: datetime(2026, 11, 26, 3, 0, tzinfo=timezone.utc))
    use_row(monkeypatch, STORED)
    response = client.post(f"/check-ins/{ENTRY_ID}/retry")
    assert response.status_code == 200
    assert len(pipeline.classified) == 1  # the pipeline ran
