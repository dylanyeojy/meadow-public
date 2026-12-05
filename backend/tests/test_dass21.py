"""Tests for DASS-21: scoring, its AI response, and its endpoints (F007, DASS-1 to DASS-7, REQ_F002).

The database is a fake that answers each query in turn and records them, and
the LLM is a fake, so these tests run without Supabase or a key.
"""

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import main
from auth import CurrentUser, get_current_user
from dass21 import (
    ANXIETY_ITEMS,
    DEPRESSION_ITEMS,
    STRESS_ITEMS,
    band_for,
    raw_scores,
    scored,
    show_support,
)
from prompts import DASS21_SYSTEM, dass21_message

USER = CurrentUser(id="user-123", token="the-users-own-token")
RESULT_ID = "4d0b7f5e-9a1c-4c62-8e3f-2b6a7d9c1e05"
REPLY = "Stress is the highest of the three this week."

# Raw sums 8, 6 and 9: doubled 16 (moderate), 12 (moderate), 18 (mild)
ROW = {
    "id": RESULT_ID,
    "created_at": "2026-12-06T04:00:00+00:00",
    "depression_score": 8,
    "anxiety_score": 6,
    "stress_score": 9,
    "ai_response": None,
}

# Raw sums 6, 6 and 6: doubled 12 (mild), 12 (moderate), 12 (normal)
PREVIOUS = {
    "id": "previous",
    "created_at": "2026-11-08T04:00:00+00:00",
    "depression_score": 6,
    "anxiety_score": 6,
    "stress_score": 6,
    "ai_response": "An earlier response.",
}


def answers_for(depression=0, anxiety=0, stress=0):
    """21 answers with one value for every question of each subscale."""
    answers = [0] * 21
    for item in DEPRESSION_ITEMS:
        answers[item - 1] = depression
    for item in ANXIETY_ITEMS:
        answers[item - 1] = anxiety
    for item in STRESS_ITEMS:
        answers[item - 1] = stress
    return answers


class FakeDatabase:
    """Answers each query with the next list in `responses`, and records every call."""

    def __init__(self, *responses):
        self.responses = list(responses)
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
        rows = self.responses.pop(0) if self.responses else []
        return SimpleNamespace(data=rows)

    def sent(self, method):
        """The arguments of every call to `method`, in order."""
        return [args for name, args in self.calls if name == method]


def must_not_be_called(*args, **kwargs):
    raise AssertionError("DASS-21 must never reach this")


@pytest.fixture
def client(monkeypatch):
    main.app.dependency_overrides[get_current_user] = lambda: USER
    # DASS-1: never classified, never routed, never written to memory
    monkeypatch.setattr(main, "classify", must_not_be_called)
    monkeypatch.setattr(main, "route", must_not_be_called)
    monkeypatch.setattr(main, "update_memory", must_not_be_called)
    monkeypatch.setattr(main, "load_memory_block", lambda user: "Has an exam on 10 December 2026")
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


def use_database(monkeypatch, *responses):
    fake = FakeDatabase(*responses)
    monkeypatch.setattr(main, "user_db", fake.connect)
    return fake


def use_key(monkeypatch, key, reply=REPLY):
    calls = []

    def fake_generate(api_key, system, message):
        calls.append((api_key, system, message))
        return reply

    monkeypatch.setattr(main, "get_api_key", lambda user: key)
    monkeypatch.setattr(main, "generate", fake_generate)
    return calls


# Scoring (pure)


def test_dass3_each_subscale_adds_its_own_seven_questions():
    assert raw_scores(answers_for(depression=3)) == {"depression": 21, "anxiety": 0, "stress": 0}
    assert raw_scores(answers_for(anxiety=2)) == {"depression": 0, "anxiety": 14, "stress": 0}
    assert raw_scores(answers_for(stress=1)) == {"depression": 0, "anxiety": 0, "stress": 7}


def test_dass3_every_question_belongs_to_exactly_one_subscale():
    every_item = DEPRESSION_ITEMS + ANXIETY_ITEMS + STRESS_ITEMS
    assert sorted(every_item) == list(range(1, 22))


def test_dass3_scores_are_doubled_to_0_to_42():
    result = scored({"depression": 21, "anxiety": 0, "stress": 7})
    assert result["depression"] == {"score": 42, "band": "extremely_severe"}
    assert result["anxiety"] == {"score": 0, "band": "normal"}
    assert result["stress"] == {"score": 14, "band": "normal"}


@pytest.mark.parametrize(
    "subscale, score, band",
    [
        ("depression", 9, "normal"), ("depression", 10, "mild"), ("depression", 14, "moderate"),
        ("depression", 21, "severe"), ("depression", 28, "extremely_severe"),
        ("anxiety", 7, "normal"), ("anxiety", 8, "mild"), ("anxiety", 10, "moderate"),
        ("anxiety", 15, "severe"), ("anxiety", 20, "extremely_severe"),
        ("stress", 14, "normal"), ("stress", 15, "mild"), ("stress", 19, "moderate"),
        ("stress", 26, "severe"), ("stress", 34, "extremely_severe"),
    ],
)
def test_dass4_published_band_boundaries(subscale, score, band):
    assert band_for(subscale, score) == band


def test_dass7_support_shows_only_from_severe():
    moderate = scored({"depression": 8, "anxiety": 6, "stress": 9})
    severe = scored({"depression": 11, "anxiety": 0, "stress": 0})
    assert show_support(moderate) is False
    assert show_support(severe) is True


# The AI response's prompt (pure)


def test_dass5_first_check_says_there_is_nothing_to_compare():
    from datetime import date

    message = dass21_message(scored(main.stored_raw(ROW)), date(2026, 12, 6), None, None, "Nothing recorded yet.")
    assert "No previous result: this is their first check." in message
    assert "Depression: 16, moderate" in message


def test_dass5_the_comparison_is_worked_out_in_code():
    from datetime import date

    message = dass21_message(
        scored(main.stored_raw(ROW)),
        date(2026, 12, 6),
        scored(main.stored_raw(PREVIOUS)),
        date(2026, 11, 8),
        "Nothing recorded yet.",
    )
    assert "Depression: was 12, now 4 higher, band moved from mild to moderate" in message
    assert "Anxiety: was 12, now unchanged, still moderate" in message
    assert "Stress: was 12, now 6 higher, band moved from normal to mild" in message


def test_dass5_the_prompt_forbids_diagnosis_treatment_and_helplines():
    assert "Never diagnose" in DASS21_SYSTEM
    assert "No medical or treatment advice" in DASS21_SYSTEM
    assert "Never write a phone number or name a helpline" in DASS21_SYSTEM
    for digits in ("1800", "7627", "15999", "999"):
        assert digits not in DASS21_SYSTEM


# POST /dass21


def test_dass3_post_saves_the_three_raw_sums_for_this_user(monkeypatch, client):
    fake = use_database(monkeypatch, [ROW])
    use_key(monkeypatch, None)

    client.post("/dass21", json={"answers": answers_for(depression=1, anxiety=1, stress=2)})

    (insert,) = fake.sent("insert")
    assert insert == (
        {"user_id": USER.id, "depression_score": 7, "anxiety_score": 7, "stress_score": 14},
    )
    assert fake.tokens == [USER.token]


def test_dass6_without_a_key_the_result_is_saved_with_no_response(monkeypatch, client):
    use_database(monkeypatch, [ROW])
    calls = use_key(monkeypatch, None)

    response = client.post("/dass21", json={"answers": answers_for()})

    assert response.status_code == 200
    assert response.json() == {
        "id": RESULT_ID,
        "created_at": "2026-12-06T04:00:00Z",
        "depression": {"score": 16, "band": "moderate"},
        "anxiety": {"score": 12, "band": "moderate"},
        "stress": {"score": 18, "band": "mild"},
        "ai_response": None,
        "ai_status": "no_api_key",
        "show_support": False,
    }
    assert calls == []


def test_dass5_with_a_key_the_response_compares_and_is_stored(monkeypatch, client):
    fake = use_database(monkeypatch, [ROW], [PREVIOUS], [ROW])
    calls = use_key(monkeypatch, "sk-test")

    response = client.post("/dass21", json={"answers": answers_for()})

    assert response.json()["ai_response"] == REPLY
    assert response.json()["ai_status"] == "complete"
    ((key, system, message),) = calls
    assert key == "sk-test"
    assert system == DASS21_SYSTEM
    assert "band moved from mild to moderate" in message
    assert "Has an exam on 10 December 2026" in message  # REQ_F306, read only
    assert ("lt", ("created_at", ROW["created_at"])) in fake.calls
    assert fake.sent("update") == [({"ai_response": REPLY},)]


def test_dass6_a_failed_response_stores_nothing_and_invents_nothing(monkeypatch, client):
    fake = use_database(monkeypatch, [ROW], [])
    use_key(monkeypatch, "sk-test", reply=None)

    response = client.post("/dass21", json={"answers": answers_for()})

    assert response.json()["ai_response"] is None
    assert response.json()["ai_status"] == "generation_failed"
    assert fake.sent("update") == []


def test_dass7_severe_results_set_show_support(monkeypatch, client):
    severe = {**ROW, "depression_score": 14}
    use_database(monkeypatch, [severe])
    use_key(monkeypatch, None)

    response = client.post("/dass21", json={"answers": answers_for()})

    assert response.json()["depression"] == {"score": 28, "band": "extremely_severe"}
    assert response.json()["show_support"] is True


@pytest.mark.parametrize(
    "answers",
    [[0] * 20, [0] * 22, [0] * 20 + [4], [0] * 20 + [-1], []],
)
def test_dass2_twenty_one_answers_of_0_to_3_only(monkeypatch, client, answers):
    fake = use_database(monkeypatch, [ROW])
    use_key(monkeypatch, None)

    assert client.post("/dass21", json={"answers": answers}).status_code == 422
    assert fake.sent("insert") == []


def test_no_raw_column_names_reach_the_app(monkeypatch, client):
    use_database(monkeypatch, [ROW])
    use_key(monkeypatch, None)
    body = client.post("/dass21", json={"answers": answers_for()}).text
    assert "_score" not in body
    assert "user_id" not in body


# GET /dass21 and GET /dass21/{id}


def test_dass10_list_returns_doubled_scores_and_bands_newest_first(monkeypatch, client):
    fake = use_database(monkeypatch, [ROW, PREVIOUS])

    response = client.get("/dass21")

    assert [item["id"] for item in response.json()] == [RESULT_ID, "previous"]
    assert response.json()[1]["depression"] == {"score": 12, "band": "mild"}
    assert ("eq", ("user_id", USER.id)) in fake.calls
    assert ("order", ("created_at", ("desc", True))) in fake.calls


@pytest.mark.parametrize(
    "stored_reply, key, status",
    [
        ("A response.", "sk-test", "complete"),
        (None, None, "no_api_key"),
        (None, "sk-test", "generation_failed"),
    ],
)
def test_dass6_detail_says_why_there_is_no_response(monkeypatch, client, stored_reply, key, status):
    use_database(monkeypatch, [{**ROW, "ai_response": stored_reply}])
    use_key(monkeypatch, key)

    response = client.get(f"/dass21/{RESULT_ID}")

    assert response.json()["ai_status"] == status
    assert response.json()["ai_response"] == stored_reply


def test_req_f002_missing_or_someone_elses_result_is_404(monkeypatch, client):
    fake = use_database(monkeypatch, [])
    assert client.get(f"/dass21/{RESULT_ID}").status_code == 404
    assert ("eq", ("user_id", USER.id)) in fake.calls


# POST /dass21/{id}/retry


def test_dass6_retry_writes_the_missing_response(monkeypatch, client):
    fake = use_database(monkeypatch, [ROW], [], [ROW])
    calls = use_key(monkeypatch, "sk-test")

    response = client.post(f"/dass21/{RESULT_ID}/retry")

    assert response.json()["ai_status"] == "complete"
    assert "first check" in calls[0][2]
    assert fake.sent("update") == [({"ai_response": REPLY},)]


def test_dass6_a_result_with_a_response_is_409_and_not_regenerated(monkeypatch, client):
    use_database(monkeypatch, [{**ROW, "ai_response": "Already written."}])
    calls = use_key(monkeypatch, "sk-test")

    assert client.post(f"/dass21/{RESULT_ID}/retry").status_code == 409
    assert calls == []


def test_req_f002_retry_of_a_missing_or_someone_elses_result_is_404(monkeypatch, client):
    use_database(monkeypatch, [])
    use_key(monkeypatch, "sk-test")
    assert client.post(f"/dass21/{RESULT_ID}/retry").status_code == 404


@pytest.mark.parametrize("method, path", [("get", "/dass21/not-an-id"), ("post", "/dass21/not-an-id/retry")])
def test_the_id_must_be_a_uuid(monkeypatch, client, method, path):
    use_database(monkeypatch, [ROW])
    assert getattr(client, method)(path).status_code == 422
