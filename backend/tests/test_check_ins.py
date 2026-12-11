"""Tests for POST /check-ins (REQ_F202 to REQ_F206, REQ_F301, REQ_F309, REQ_F311, REQ_F403).

The database and the classifier are replaced with fakes, so these tests run
without Supabase, the classifier or a network. The routing core is the real
one, already covered by test_routing.py.
"""

from datetime import date, datetime, timezone
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import clock
import main
from auth import CurrentUser, get_current_user
from llm_client import Reply
from prompts import PATH_INSTRUCTIONS

USER = CurrentUser(id="user-123", token="the-users-own-token")
CHECK_IN_ID = "check-in-456"
CREATED_AT = "2026-11-25T10:00:00+00:00"

VALID_BODY = {
    "mood": 4,
    "sleep_quality": 4,
    "anxiety": 4,
    "social_connectedness": 4,
    "journal_text": "Long day of lectures but I finished my assignment and feel better.",
    "template_used": None,
}

SUICIDAL_TOP = {"Normal": 0.1, "Anxiety": 0.1, "Depression": 0.1, "Suicidal": 0.7}
GREY_ZONE = {"Normal": 0.6, "Anxiety": 0.1, "Depression": 0.1, "Suicidal": 0.2}
NORMAL_CLEAR = {"Normal": 0.9, "Anxiety": 0.04, "Depression": 0.04, "Suicidal": 0.02}


class FakeDatabase:
    """Records what the endpoint writes, in place of the real Supabase tables."""

    def __init__(self):
        self.tokens = []  # the token each connection was opened with
        self.inserts = []  # (table, values)
        self.updates = []  # (table, values, (column, value))
        self.today = []  # what the lookup for today's check-in finds
        self.lookups = []  # (method, args) of every filter on a lookup

    def connect(self, token):
        self.tokens.append(token)
        return self

    # `with user_db(token) as db:` needs these two
    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def table(self, name):
        return FakeQuery(self, name)


class FakeQuery:
    def __init__(self, database, table):
        self.database = database
        self.table = table
        self.rows = []
        self.lookup = False

    # A select is the lookup for today's check-in (the daily limit)
    def select(self, columns):
        self.lookup = True
        self.rows = self.database.today
        return self

    def gte(self, *args):
        self.database.lookups.append(("gte", args))
        return self

    def lt(self, *args):
        self.database.lookups.append(("lt", args))
        return self

    def order(self, *args, **kwargs):
        return self

    def limit(self, *args):
        return self

    def insert(self, values):
        self.database.inserts.append((self.table, values))
        self.rows = [{**values, "id": CHECK_IN_ID, "created_at": CREATED_AT}]
        return self

    def update(self, values):
        self.pending = values
        return self

    def eq(self, column, value):
        if self.lookup:
            self.database.lookups.append(("eq", (column, value)))
        else:
            self.database.updates.append((self.table, self.pending, (column, value)))
        return self

    def execute(self):
        return SimpleNamespace(data=self.rows)


@pytest.fixture
def database(monkeypatch):
    fake = FakeDatabase()
    monkeypatch.setattr(main, "user_db", fake.connect)
    return fake


@pytest.fixture
def client():
    main.app.dependency_overrides[get_current_user] = lambda: USER
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


def classifier_returning(monkeypatch, probabilities):
    """Replace the classifier client. Returns the list of texts it was sent."""
    sent = []

    def fake_classify(journal_text):
        sent.append(journal_text)
        return probabilities

    monkeypatch.setattr(main, "classify", fake_classify)
    return sent


REPLY = "That sounds like a full day, and you still made time to write."
MEMORY_BLOCK = "Name: Aina\n\nDurable facts (ongoing):\n- Finds group projects stressful"


@pytest.fixture(autouse=True)
def memory_updates(monkeypatch):
    """Every test starts with no key and an LLM that must not be called.

    The memory read and write are faked; they have their own tests in
    test_memory.py and test_memory_update.py. Returns the arguments of each
    scheduled memory update (the test client runs background tasks at once).
    """

    def must_not_be_called(*args):
        pytest.fail("generate was called")

    scheduled = []
    monkeypatch.setattr(main, "get_api_key", lambda user: None)
    monkeypatch.setattr(main, "generate", must_not_be_called)
    monkeypatch.setattr(main, "load_memory_block", lambda user: MEMORY_BLOCK)
    monkeypatch.setattr(main, "update_memory", lambda *args: scheduled.append(args))
    return scheduled


def llm_returning(monkeypatch, reply, key="sk-test", busy=False):
    """Give the user a key and replace the LLM. Returns the (key, system prompt, user message) of each call.

    `busy` makes a failed call look like a provider's HTTP 503 (CP-79).
    """
    calls = []

    def fake_generate_reply(api_key, system_prompt, user_message):
        calls.append((api_key, system_prompt, user_message))
        return Reply(text=reply, busy=busy)

    def fake_generate(api_key, system_prompt, user_message):
        return fake_generate_reply(api_key, system_prompt, user_message).text

    monkeypatch.setattr(main, "get_api_key", lambda user: key)
    monkeypatch.setattr(main, "generate", fake_generate)
    monkeypatch.setattr(main, "generate_reply", fake_generate_reply)
    return calls


def saved_response(database):
    """The llm_response values written to check_ins."""
    return [values["llm_response"] for table, values, _ in database.updates if "llm_response" in values]


# ---------------------------------------------------------------------------
# Validation: rejected before anything is saved (REQ_F202, REQ_F204).
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "change",
    [
        {"mood": 0},
        {"sleep_quality": 6},
        {"anxiety": 3.5},
        {"social_connectedness": None},
    ],
    ids=["mood_0", "sleep_6", "anxiety_not_whole", "social_missing"],
)
def test_req_f202_rating_outside_1_to_5_is_rejected(client, database, monkeypatch, change):
    sent = classifier_returning(monkeypatch, NORMAL_CLEAR)
    response = client.post("/check-ins", json={**VALID_BODY, **change})
    assert response.status_code == 422
    assert database.inserts == []
    assert sent == []


@pytest.mark.parametrize(
    "journal_text",
    ["", "   ", "one two three four five six seven eight nine"],
    ids=["empty", "spaces_only", "nine_words"],
)
def test_req_f204_journal_under_10_words_is_rejected(client, database, monkeypatch, journal_text):
    classifier_returning(monkeypatch, NORMAL_CLEAR)
    response = client.post("/check-ins", json={**VALID_BODY, "journal_text": journal_text})
    assert response.status_code == 422
    assert database.inserts == []


def test_req_f204_exactly_10_words_across_lines_is_accepted(client, database, monkeypatch):
    classifier_returning(monkeypatch, NORMAL_CLEAR)
    text = "  one\ntwo   three\n\nfour five six seven eight nine ten  "
    response = client.post("/check-ins", json={**VALID_BODY, "journal_text": text})
    assert response.status_code == 200


def test_req_f205_unknown_template_is_rejected(client, database, monkeypatch):
    classifier_returning(monkeypatch, NORMAL_CLEAR)
    response = client.post("/check-ins", json={**VALID_BODY, "template_used": "poem"})
    assert response.status_code == 422
    assert database.inserts == []


def test_req_f001_no_token_is_rejected(database):
    # REQ_F001 and REQ_F103: every feature needs a signed-in session.
    # No dependency override here: the real token check runs.
    response = TestClient(main.app).post("/check-ins", json=VALID_BODY)
    assert response.status_code == 401
    assert database.inserts == []


# ---------------------------------------------------------------------------
# Saving and classifying (REQ_F206, REQ_F301, REQ_F309, NF002).
# ---------------------------------------------------------------------------


def test_req_f309_check_in_is_saved_as_entered_for_this_user(client, database, monkeypatch):
    classifier_returning(monkeypatch, NORMAL_CLEAR)
    body = {**VALID_BODY, "template_used": "gratitude"}
    client.post("/check-ins", json=body)
    assert database.inserts == [("check_ins", {**body, "user_id": USER.id})]


def test_nf002_database_is_reached_with_the_users_own_token(client, database, monkeypatch):
    classifier_returning(monkeypatch, NORMAL_CLEAR)
    client.post("/check-ins", json=VALID_BODY)
    assert database.tokens
    assert all(token == USER.token for token in database.tokens)


def test_req_f301_classifier_is_sent_the_journal_text(client, database, monkeypatch):
    sent = classifier_returning(monkeypatch, NORMAL_CLEAR)
    client.post("/check-ins", json=VALID_BODY)
    assert sent == [VALID_BODY["journal_text"]]


def test_req_f304_route_and_classification_are_stored_on_the_same_row(client, database, monkeypatch):
    classifier_returning(monkeypatch, GREY_ZONE)
    client.post("/check-ins", json=VALID_BODY)
    assert database.updates == [
        (
            "check_ins",
            {
                "classification_label": "Normal",
                "class_probabilities": GREY_ZONE,
                "distress_score": 2.0,
                "route": "heightened",
            },
            ("id", CHECK_IN_ID),
        )
    ]


# ---------------------------------------------------------------------------
# Classifier failure: saved, no route guessed (REQ_F309, REQ_F311).
# ---------------------------------------------------------------------------


def test_req_f311_classifier_failure_saves_without_a_route(client, database, monkeypatch):
    classifier_returning(monkeypatch, None)
    response = client.post("/check-ins", json=VALID_BODY)
    assert response.status_code == 200
    assert len(database.inserts) == 1
    assert database.updates == []  # classification columns stay empty
    assert response.json()["outcome"] == "no_response"
    assert response.json()["display"]["kind"] == "classification_unavailable"
    assert response.json()["display"]["retryable"] is True


# ---------------------------------------------------------------------------
# What the app is told: a layout, never a route or a label.
# ---------------------------------------------------------------------------


HOTLINES = [
    ("MIASA Crisis Helpline", "1800-180-066"),
    ("Befrienders KL", "03-7627 2929"),
]


def hotlines(display):
    return [(h["name"], h["number"]) for h in display["hotlines"]]


# Crisis (REQ_F401 to REQ_F406, Figure 3.8).


def test_req_f405_keyless_crisis_shows_the_static_crisis_layout(client, database, monkeypatch):
    # Best possible mood: the classifier signal alone escalates (REQ_F305).
    # No key (the default fixture), so the LLM is never called.
    classifier_returning(monkeypatch, SUICIDAL_TOP)
    body = {**VALID_BODY, "mood": 5, "sleep_quality": 5, "anxiety": 5, "social_connectedness": 5}
    response = client.post("/check-ins", json=body).json()
    assert response["outcome"] == "no_response"
    assert response["display"]["kind"] == "crisis"  # never no_api_key on crisis
    assert response["display"]["body"] is None
    assert response["display"]["retryable"] is True
    assert hotlines(response["display"]) == HOTLINES  # REQ_F403


def test_req_f405_failed_crisis_generation_shows_the_static_crisis_layout(client, database, monkeypatch):
    classifier_returning(monkeypatch, SUICIDAL_TOP)
    llm_returning(monkeypatch, None)
    response = client.post("/check-ins", json=VALID_BODY).json()
    assert response["outcome"] == "no_response"
    assert response["display"]["kind"] == "crisis"
    assert response["display"]["body"] is None
    assert response["display"]["retryable"] is True
    assert hotlines(response["display"]) == HOTLINES
    assert saved_response(database) == []


def test_req_f401_crisis_reply_comes_with_the_two_fixed_hotlines(client, database, monkeypatch):
    classifier_returning(monkeypatch, SUICIDAL_TOP)
    calls = llm_returning(monkeypatch, REPLY)
    response = client.post("/check-ins", json=VALID_BODY).json()
    assert response["outcome"] == "complete"
    assert response["display"]["kind"] == "crisis"
    assert response["display"]["body"] == REPLY
    assert response["display"]["retryable"] is False
    assert hotlines(response["display"]) == HOTLINES  # REQ_F403, REQ_F404
    assert saved_response(database) == [REPLY]
    # The crisis instruction set was used, not the ordinary one (REQ_F401).
    _, system_prompt, _ = calls[0]
    assert PATH_INSTRUCTIONS["crisis"] in system_prompt


# Standard and heightened (REQ_F307, REQ_F310, LLM-9).


@pytest.mark.parametrize(
    "probabilities", [GREY_ZONE, NORMAL_CLEAR], ids=["heightened", "standard"]
)
def test_llm9_no_key_saves_and_points_to_the_key_field(client, database, monkeypatch, probabilities):
    classifier_returning(monkeypatch, probabilities)
    response = client.post("/check-ins", json=VALID_BODY).json()
    assert response["outcome"] == "no_response"
    assert response["display"] == {
        "kind": "no_api_key", "body": None, "hotlines": None, "retryable": True
    }
    assert len(database.inserts) == 1  # REQ_F309


def test_req_f310_heightened_failure_gets_the_supportive_fallback(client, database, monkeypatch):
    classifier_returning(monkeypatch, GREY_ZONE)
    llm_returning(monkeypatch, None)
    response = client.post("/check-ins", json=VALID_BODY).json()
    assert response["outcome"] == "no_response"
    assert response["display"] == {
        "kind": "supportive_fallback", "body": None, "hotlines": None, "retryable": True
    }
    assert saved_response(database) == []


def test_req_f310_standard_failure_gets_generation_failed(client, database, monkeypatch):
    classifier_returning(monkeypatch, NORMAL_CLEAR)
    llm_returning(monkeypatch, None)
    response = client.post("/check-ins", json=VALID_BODY).json()
    assert response["outcome"] == "no_response"
    assert response["display"] == {
        "kind": "generation_failed", "body": None, "hotlines": None, "retryable": True
    }
    assert saved_response(database) == []


def test_req_f310_a_busy_provider_on_the_standard_path_gets_provider_busy(client, database, monkeypatch):
    # CP-79: the app says the AI service is busy, and offers no immediate retry.
    classifier_returning(monkeypatch, NORMAL_CLEAR)
    llm_returning(monkeypatch, None, busy=True)
    response = client.post("/check-ins", json=VALID_BODY).json()
    assert response["outcome"] == "no_response"
    assert response["display"] == {
        "kind": "provider_busy", "body": None, "hotlines": None, "retryable": True
    }
    assert saved_response(database) == []


@pytest.mark.parametrize(
    "probabilities, kind",
    [(GREY_ZONE, "supportive_fallback"), (SUICIDAL_TOP, "crisis")],
    ids=["heightened", "crisis"],
)
def test_req_f310_a_busy_provider_never_changes_the_heightened_or_crisis_layout(
    client, database, monkeypatch, probabilities, kind
):
    # Support comes first on these paths, so they keep their own layouts (CP-79).
    classifier_returning(monkeypatch, probabilities)
    llm_returning(monkeypatch, None, busy=True)
    response = client.post("/check-ins", json=VALID_BODY).json()
    assert response["display"]["kind"] == kind


@pytest.mark.parametrize(
    "probabilities, kind",
    [(GREY_ZONE, "response_gentle"), (NORMAL_CLEAR, "response")],
    ids=["heightened", "standard"],
)
def test_req_f307_reply_is_saved_and_shown(client, database, monkeypatch, probabilities, kind):
    classifier_returning(monkeypatch, probabilities)
    llm_returning(monkeypatch, REPLY)
    response = client.post("/check-ins", json=VALID_BODY).json()
    assert response["outcome"] == "complete"
    assert response["display"] == {
        "kind": kind, "body": REPLY, "hotlines": None, "retryable": False
    }
    assert saved_response(database) == [REPLY]


def test_req_f307_llm_gets_the_routed_prompt_and_the_journal(client, database, monkeypatch):
    classifier_returning(monkeypatch, NORMAL_CLEAR)
    calls = llm_returning(monkeypatch, REPLY)
    client.post("/check-ins", json=VALID_BODY)
    api_key, system_prompt, user_message = calls[0]
    assert api_key == "sk-test"
    assert system_prompt == main.system_prompt("standard", "standard_all_clear")
    assert f"<journal>\n{VALID_BODY['journal_text']}\n</journal>" in user_message
    assert f"<memory>\n{MEMORY_BLOCK}\n</memory>" in user_message  # REQ_F306
    assert user_message.startswith("Written on Wednesday 25 November 2026.")  # CREATED_AT, Malaysia time
    assert USER.id not in user_message  # no user id leaves the backend


# The memory update (REQ_F308, MEM-7, Figure 3.5).


@pytest.mark.parametrize(
    "probabilities", [SUICIDAL_TOP, GREY_ZONE, NORMAL_CLEAR],
    ids=["crisis", "heightened", "standard"],
)
def test_req_f308_memory_update_is_scheduled_after_every_generated_reply(
    client, database, monkeypatch, memory_updates, probabilities
):
    # All three paths, crisis included (CP-61). No classifier label is passed on.
    classifier_returning(monkeypatch, probabilities)
    llm_returning(monkeypatch, REPLY)
    client.post("/check-ins", json=VALID_BODY)
    assert memory_updates == [
        (USER, "sk-test", VALID_BODY["journal_text"], REPLY, date(2026, 11, 25))
    ]


@pytest.mark.parametrize(
    "probabilities, reply, key",
    [(SUICIDAL_TOP, None, "sk-test"), (SUICIDAL_TOP, None, None),
     (GREY_ZONE, None, "sk-test"), (NORMAL_CLEAR, None, "sk-test"), (NORMAL_CLEAR, None, None),
     (None, None, "sk-test")],
    ids=["crisis_failed", "crisis_no_key", "heightened_failed",
         "standard_failed", "no_key", "classifier_failed"],
)
def test_req_f308_no_memory_update_without_a_generated_reply(
    client, database, monkeypatch, memory_updates, probabilities, reply, key
):
    # No reply, no memory update: the static crisis layout and every fallback.
    classifier_returning(monkeypatch, probabilities)
    llm_returning(monkeypatch, reply, key=key)
    client.post("/check-ins", json=VALID_BODY)
    assert memory_updates == []


@pytest.mark.parametrize(
    "probabilities, reply",
    [(SUICIDAL_TOP, None), (SUICIDAL_TOP, REPLY), (GREY_ZONE, None), (GREY_ZONE, REPLY),
     (NORMAL_CLEAR, None), (NORMAL_CLEAR, REPLY)],
    ids=["crisis_failed", "crisis_reply", "heightened_failed", "heightened_reply",
         "standard_failed", "standard_reply"],
)
def test_req_f309_check_in_is_saved_whatever_the_outcome(client, database, monkeypatch, probabilities, reply):
    classifier_returning(monkeypatch, probabilities)
    llm_returning(monkeypatch, reply)
    response = client.post("/check-ins", json=VALID_BODY)
    assert response.status_code == 200
    assert database.inserts == [("check_ins", {**VALID_BODY, "user_id": USER.id})]


@pytest.mark.parametrize(
    "probabilities",
    [SUICIDAL_TOP, GREY_ZONE, NORMAL_CLEAR, None],
    ids=["crisis", "heightened", "standard", "classifier_failed"],
)
def test_reply_carries_no_label_score_or_route(client, database, monkeypatch, probabilities):
    # Safety rule: nothing the classifier or router produced reaches the app.
    classifier_returning(monkeypatch, probabilities)
    llm_returning(monkeypatch, REPLY)
    response = client.post("/check-ins", json=VALID_BODY)
    reply = response.json()
    assert set(reply) == {"check_in_id", "created_at", "outcome", "display"}
    assert set(reply["display"]) == {"kind", "body", "hotlines", "retryable"}
    text = response.text.lower()
    for leaked in ["suicidal", "normal", "anxiety", "depression", "probabilit",
                   "distress", "route", "label", "heightened", "standard"]:
        assert leaked not in text


# ---------------------------------------------------------------------------
# One check-in per Malaysian day. No SRS id covers this rule (TESTS.md, F002).
# ---------------------------------------------------------------------------


def test_daily_limit_second_check_in_same_day_is_409_and_nothing_saved(client, database, monkeypatch):
    database.today = [{"id": "todays-entry"}]
    sent = classifier_returning(monkeypatch, NORMAL_CLEAR)
    response = client.post("/check-ins", json=VALID_BODY)
    assert response.status_code == 409
    assert database.inserts == []  # nothing new saved
    assert database.updates == []  # the first entry untouched
    assert sent == []  # never classified


def test_daily_limit_lookup_covers_the_malaysian_day(client, database, monkeypatch):
    # 15:59 UTC is 11:59 pm in Malaysia, still 10 December
    monkeypatch.setattr(clock, "now", lambda: datetime(2026, 12, 10, 15, 59, tzinfo=timezone.utc))
    classifier_returning(monkeypatch, NORMAL_CLEAR)
    client.post("/check-ins", json=VALID_BODY)
    assert ("eq", ("user_id", USER.id)) in database.lookups
    assert ("gte", ("created_at", "2026-12-10T00:00:00+08:00")) in database.lookups
    assert ("lt", ("created_at", "2026-12-11T00:00:00+08:00")) in database.lookups


def test_daily_limit_first_check_in_after_malaysian_midnight_is_accepted(client, database, monkeypatch):
    # 16:00 UTC is midnight in Malaysia: the window has moved to 11 December
    monkeypatch.setattr(clock, "now", lambda: datetime(2026, 12, 10, 16, 0, tzinfo=timezone.utc))
    classifier_returning(monkeypatch, NORMAL_CLEAR)
    response = client.post("/check-ins", json=VALID_BODY)
    assert response.status_code == 200
    assert ("gte", ("created_at", "2026-12-11T00:00:00+08:00")) in database.lookups
    assert len(database.inserts) == 1


def test_daily_limit_a_day_whose_entry_was_deleted_accepts_a_new_one(client, database, monkeypatch):
    # Deletes remove the row, so the lookup for today finds nothing
    database.today = []
    classifier_returning(monkeypatch, NORMAL_CLEAR)
    response = client.post("/check-ins", json=VALID_BODY)
    assert response.status_code == 200
    assert len(database.inserts) == 1
