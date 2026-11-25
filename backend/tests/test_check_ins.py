"""Tests for POST /check-ins (REQ_F202 to REQ_F206, REQ_F301, REQ_F309, REQ_F311, REQ_F403).

The database and the classifier are replaced with fakes, so these tests run
without Supabase, the classifier or a network. The routing core is the real
one, already covered by test_routing.py.
"""

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import main
from auth import CurrentUser, get_current_user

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

    def insert(self, values):
        self.database.inserts.append((self.table, values))
        self.rows = [{**values, "id": CHECK_IN_ID, "created_at": CREATED_AT}]
        return self

    def update(self, values):
        self.pending = values
        return self

    def eq(self, column, value):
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


def test_req_f101_no_token_is_rejected(database):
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


def test_req_f403_crisis_shows_exactly_the_two_fixed_hotlines(client, database, monkeypatch):
    # Best possible mood: the classifier signal alone escalates (REQ_F305).
    classifier_returning(monkeypatch, SUICIDAL_TOP)
    body = {**VALID_BODY, "mood": 5, "sleep_quality": 5, "anxiety": 5, "social_connectedness": 5}
    display = client.post("/check-ins", json=body).json()["display"]
    assert display["kind"] == "crisis"
    assert display["body"] is None  # static crisis layout (REQ_F405)
    assert [(h["name"], h["number"]) for h in display["hotlines"]] == [
        ("MIASA Crisis Helpline", "1800-180-066"),
        ("Befrienders KL", "03-7627 2929"),
    ]


def test_req_f310_heightened_gets_the_supportive_fallback(client, database, monkeypatch):
    classifier_returning(monkeypatch, GREY_ZONE)
    display = client.post("/check-ins", json=VALID_BODY).json()["display"]
    assert display["kind"] == "supportive_fallback"
    assert display["hotlines"] is None


def test_req_f310_standard_gets_generation_failed(client, database, monkeypatch):
    classifier_returning(monkeypatch, NORMAL_CLEAR)
    display = client.post("/check-ins", json=VALID_BODY).json()["display"]
    assert display["kind"] == "generation_failed"
    assert display["hotlines"] is None


@pytest.mark.parametrize(
    "probabilities",
    [SUICIDAL_TOP, GREY_ZONE, NORMAL_CLEAR, None],
    ids=["crisis", "heightened", "standard", "classifier_failed"],
)
def test_reply_carries_no_label_score_or_route(client, database, monkeypatch, probabilities):
    # Safety rule: nothing the classifier or router produced reaches the app.
    classifier_returning(monkeypatch, probabilities)
    response = client.post("/check-ins", json=VALID_BODY)
    reply = response.json()
    assert set(reply) == {"check_in_id", "created_at", "outcome", "display"}
    assert set(reply["display"]) == {"kind", "body", "hotlines", "retryable"}
    text = response.text.lower()
    for leaked in ["suicidal", "normal", "anxiety", "depression", "probabilit",
                   "distress", "route", "label", "heightened", "standard"]:
        assert leaked not in text
