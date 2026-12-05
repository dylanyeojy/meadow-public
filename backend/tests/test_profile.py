"""Tests for GET /profile and PATCH /profile (REQ_F106, REQ_F107, NF002, REQ_F002).

The database is a fake that records the query and returns fixed rows, so these
tests run without Supabase.
"""

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

import main
from auth import CurrentUser, get_current_user

USER = CurrentUser(id="user-123", token="the-users-own-token")

ROW = {
    "name": "Aina Rahman",
    "university": "Sunway University",
    "course": "Psychology",
    "year_of_study": "2",
    "reminder_config": {"enabled": True, "times": ["09:00", "21:00"], "days": [1, 1, 1, 1, 1, 1, 1]},
    "encrypted_api_key": None,
}


class FakeDatabase:
    """Returns `rows` for any query, and records the token and every call made.

    `first` replaces the rows for the first query only, such as an update that
    found no profile to change.
    """

    def __init__(self, rows, first=None):
        self.rows = rows
        self.first = first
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
        # select, eq and upsert all just record and chain
        def record(*args, **kwargs):
            self.calls.append((method, args + tuple(kwargs.items())))
            return self

        return record

    def execute(self):
        if self.first is not None:
            rows, self.first = self.first, None
            return SimpleNamespace(data=rows)
        return SimpleNamespace(data=self.rows)


def use_rows(monkeypatch, rows, first=None):
    fake = FakeDatabase(rows, first)
    monkeypatch.setattr(main, "user_db", fake.connect)
    return fake


@pytest.fixture
def client():
    main.app.dependency_overrides[get_current_user] = lambda: USER
    yield TestClient(main.app)
    main.app.dependency_overrides.clear()


# GET /profile


def test_req_f106_returns_the_saved_profile(monkeypatch, client):
    use_rows(monkeypatch, [ROW])

    response = client.get("/profile")

    assert response.status_code == 200
    assert response.json() == {
        "name": "Aina Rahman",
        "university": "Sunway University",
        "course": "Psychology",
        "year_of_study": "2",
        "reminder_config": {"enabled": True, "times": ["09:00", "21:00"], "days": [1, 1, 1, 1, 1, 1, 1]},
        "has_api_key": False,
    }


def test_req_f106_no_profile_yet_is_404_so_the_app_opens_onboarding(monkeypatch, client):
    use_rows(monkeypatch, [])

    response = client.get("/profile")

    assert response.status_code == 404


def test_req_f107_skipped_reminders_read_as_off(monkeypatch, client):
    # The column's default, left when onboarding's reminder step is skipped
    use_rows(monkeypatch, [{**ROW, "reminder_config": {}}])

    response = client.get("/profile")

    assert response.status_code == 200
    assert response.json()["reminder_config"] == {"enabled": False, "times": [], "days": [0, 0, 0, 0, 0, 0, 0]}


def test_nf002_a_stored_key_shows_only_as_has_api_key(monkeypatch, client):
    use_rows(monkeypatch, [{**ROW, "encrypted_api_key": "gAAAA-encrypted-blob"}])

    response = client.get("/profile")

    assert response.json()["has_api_key"] is True
    assert "gAAAA-encrypted-blob" not in response.text
    assert "encrypted_api_key" not in response.text


def test_req_f002_get_reads_with_the_users_token_and_own_id(monkeypatch, client):
    fake = use_rows(monkeypatch, [ROW])

    client.get("/profile")

    assert fake.tokens == ["the-users-own-token"]
    assert ("eq", ("user_id", "user-123")) in fake.calls


# PATCH /profile


def test_req_f106_onboarding_save_creates_the_row_for_this_user(monkeypatch, client):
    # The update finds no row, so the profile is inserted
    fake = use_rows(monkeypatch, [ROW], first=[])
    details = {"name": "Aina Rahman", "university": "Sunway University", "course": "Psychology", "year_of_study": "2"}

    response = client.patch("/profile", json=details)

    assert response.status_code == 200
    assert ("insert", ({**details, "user_id": "user-123"},)) in fake.calls
    assert response.json()["name"] == "Aina Rahman"


def test_cp71_a_new_profile_gets_the_starter_quotes_and_a_later_edit_does_not(monkeypatch, client):
    seeded = []
    monkeypatch.setattr(main, "seed_starter_quotes", lambda db, user: seeded.append(user.id))

    use_rows(monkeypatch, [ROW], first=[])
    client.patch("/profile", json={"name": "Aina Rahman"})
    assert seeded == ["user-123"]

    use_rows(monkeypatch, [ROW])
    client.patch("/profile", json={"course": "Psychology"})
    assert seeded == ["user-123"]  # only once, when the profile is created


def test_req_f106_a_later_edit_updates_only_the_changed_field(monkeypatch, client):
    fake = use_rows(monkeypatch, [ROW])

    client.patch("/profile", json={"course": "Psychology"})

    assert ("update", ({"course": "Psychology"},)) in fake.calls
    assert ("eq", ("user_id", "user-123")) in fake.calls
    assert not any(method == "insert" for method, _ in fake.calls)


def test_req_f107_saves_reminder_settings_without_resending_the_name(monkeypatch, client):
    # The save that failed live: an upsert of only the reminders broke the NOT NULL name
    fake = use_rows(monkeypatch, [ROW])
    reminders = {"enabled": True, "times": ["21:00"], "days": [0, 1, 1, 1, 1, 1, 0]}

    response = client.patch("/profile", json={"reminder_config": reminders})

    assert response.status_code == 200
    assert ("update", ({"reminder_config": reminders},)) in fake.calls
    assert not any(method in ("insert", "upsert") for method, _ in fake.calls)


def test_req_f106_a_first_save_without_a_name_is_422(monkeypatch, client):
    fake = use_rows(monkeypatch, [], first=[])

    response = client.patch("/profile", json={"course": "Psychology"})

    assert response.status_code == 422
    assert not any(method == "insert" for method, _ in fake.calls)


def test_req_f002_patch_writes_with_the_users_token(monkeypatch, client):
    fake = use_rows(monkeypatch, [ROW])

    client.patch("/profile", json={"name": "Aina"})

    assert set(fake.tokens) == {"the-users-own-token"}
