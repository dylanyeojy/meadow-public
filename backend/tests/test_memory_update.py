"""Tests for the Memory Engine's write path (REQ_F308, MEM-4, MEM-7 to MEM-10, CP-48)."""

from datetime import date, datetime, timedelta, timezone
from types import SimpleNamespace

import pytest

import memory_update
from auth import CurrentUser
from memory_update import CEILING, MemoryPlan, plan_memory_update, update_message

USER = CurrentUser(id="user-123", token="the-users-own-token")
NOW = datetime(2026, 11, 27, 4, 0, tzinfo=timezone.utc)  # 12 noon in Malaysia
TODAY = date(2026, 11, 27)


def fact(id, category="durable", days_old=1, expires_on=None, text=None):
    return {
        "id": id,
        "fact_text": text or f"Fact {id}",
        "category": category,
        "updated_at": (NOW - timedelta(days=days_old)).isoformat(),
        "expires_on": expires_on,
    }


def result(new_facts=(), archive_ids=(), reaffirm_ids=()):
    return {
        "new_facts": list(new_facts),
        "archive_ids": list(archive_ids),
        "reaffirm_ids": list(reaffirm_ids),
    }


def plan(active, update):
    return plan_memory_update(active, update, TODAY, NOW)


# The three operations (MEM-4, CP-48).


def test_mem4_no_changes_gives_an_empty_plan():
    assert plan([fact("a")], result()) == MemoryPlan([], [], [])


def test_mem4_inserts_archives_and_reaffirms():
    active = [fact("a"), fact("b"), fact("c")]
    update = result(
        new_facts=[{"fact_text": "Joined the badminton club", "category": "durable", "expires_on": None}],
        archive_ids=["a"],
        reaffirm_ids=["c"],
    )
    assert plan(active, update) == MemoryPlan(
        inserts=[{"fact_text": "Joined the badminton club", "category": "durable", "expires_on": None}],
        archive_ids=["a"],
        reaffirm_ids=["c"],
    )


def test_mem8_ids_not_in_the_fetched_set_are_ignored():
    update = result(archive_ids=["a", "someone-elses-fact", 7], reaffirm_ids=["ghost"])
    assert plan([fact("a")], update) == MemoryPlan([], ["a"], [])


def test_an_id_both_archived_and_reaffirmed_is_reaffirmed():
    assert plan([fact("a")], result(archive_ids=["a"], reaffirm_ids=["a"])) == MemoryPlan([], [], ["a"])


def test_a_malformed_result_changes_nothing():
    update = {"new_facts": "not a list", "archive_ids": None}
    assert plan([fact("a")], update) == MemoryPlan([], [], [])


# Checking new facts.


@pytest.mark.parametrize(
    "item",
    [
        {"fact_text": "   ", "category": "durable", "expires_on": None},
        {"fact_text": "Likes tea", "category": "forever", "expires_on": None},
        {"fact_text": 42, "category": "durable", "expires_on": None},
        "Likes tea",
    ],
    ids=["blank_text", "unknown_category", "text_not_a_string", "not_an_object"],
)
def test_invalid_new_facts_are_dropped(item):
    assert plan([], result(new_facts=[item])).inserts == []


def test_new_fact_text_is_trimmed_only():
    item = {"fact_text": "  Has a part-time job at a cafe  ", "category": "durable", "expires_on": None}
    assert plan([], result(new_facts=[item])).inserts[0]["fact_text"] == "Has a part-time job at a cafe"


def test_a_durable_fact_never_keeps_an_expiry_date():
    item = {"fact_text": "Lives with two housemates", "category": "durable", "expires_on": "2026-12-31"}
    assert plan([], result(new_facts=[item])).inserts[0]["expires_on"] is None


def test_a_temporary_fact_keeps_a_valid_expiry_date():
    item = {"fact_text": "Has a statistics exam on 1 December 2026", "category": "temporary", "expires_on": "2026-12-01"}
    assert plan([], result(new_facts=[item])).inserts[0]["expires_on"] == "2026-12-01"


def test_an_unreadable_expiry_date_is_dropped_but_the_fact_kept():
    item = {"fact_text": "Moving out soon", "category": "temporary", "expires_on": "next Friday"}
    assert plan([], result(new_facts=[item])).inserts == [
        {"fact_text": "Moving out soon", "category": "temporary", "expires_on": None}
    ]


def test_a_new_fact_already_expired_is_dropped():
    item = {"fact_text": "Had a quiz on 20 November 2026", "category": "temporary", "expires_on": "2026-11-20"}
    assert plan([], result(new_facts=[item])).inserts == []


# Expiry (MEM-10, CP-48).


def test_mem10_dated_temporary_fact_is_archived_once_its_date_has_passed():
    active = [
        fact("passed", "temporary", expires_on="2026-11-26"),
        fact("today", "temporary", expires_on="2026-11-27"),
        fact("future", "temporary", expires_on="2026-12-01"),
    ]
    assert plan(active, result()).archive_ids == ["passed"]


def test_mem10_a_passed_date_wins_over_reaffirming():
    active = [fact("a", "temporary", expires_on="2026-11-01")]
    assert plan(active, result(reaffirm_ids=["a"])) == MemoryPlan([], ["a"], [])


def test_mem10_undated_temporary_fact_is_archived_after_60_days():
    active = [fact("old", "temporary", days_old=61), fact("recent", "temporary", days_old=59)]
    assert plan(active, result()).archive_ids == ["old"]


def test_mem10_reaffirming_keeps_an_old_undated_temporary_fact():
    active = [fact("old", "temporary", days_old=61)]
    assert plan(active, result(reaffirm_ids=["old"])) == MemoryPlan([], [], ["old"])


def test_mem10_durable_facts_never_expire_on_age():
    assert plan([fact("ancient", "durable", days_old=900)], result()).archive_ids == []


# The ceiling (MEM-9).


def test_mem9_at_the_ceiling_nothing_is_archived():
    active = [fact(str(n), days_old=n + 1) for n in range(CEILING - 1)]
    new = [{"fact_text": "One more", "category": "durable", "expires_on": None}]
    assert plan(active, result(new_facts=new)).archive_ids == []


def test_mem9_above_the_ceiling_the_least_recently_updated_are_archived():
    active = [fact(str(n), days_old=n + 1) for n in range(CEILING)]  # "49" is the oldest
    new = [
        {"fact_text": "First new", "category": "durable", "expires_on": None},
        {"fact_text": "Second new", "category": "durable", "expires_on": None},
    ]
    planned = plan(active, result(new_facts=new))
    assert planned.archive_ids == ["48", "49"]
    assert len(planned.inserts) == 2


def test_mem9_a_reaffirmed_fact_counts_as_just_updated():
    active = [fact(str(n), days_old=n + 1) for n in range(CEILING)]
    new = [{"fact_text": "New", "category": "durable", "expires_on": None}]
    planned = plan(active, result(new_facts=new, reaffirm_ids=["49"]))
    assert planned.archive_ids == ["48"]
    assert planned.reaffirm_ids == ["49"]


def test_mem9_archived_and_expired_facts_free_space_first():
    active = [fact(str(n), days_old=n + 1) for n in range(CEILING - 1)]
    active.append(fact("spent", "temporary", expires_on="2026-11-01"))
    new = [{"fact_text": "New", "category": "durable", "expires_on": None}]
    assert plan(active, result(new_facts=new)).archive_ids == ["spent"]


# What the update call is sent.


def test_update_message_lists_facts_with_their_ids():
    active = [
        fact("a1", "durable", text="Finds group projects stressful"),
        fact("b2", "temporary", expires_on="2026-12-01", text="Has a statistics exam on 1 December 2026"),
    ]
    message = update_message(active, "Group meeting went well today.", "Glad it went well.", TODAY)
    assert message.startswith("Written on Friday 27 November 2026.")
    # A calendar, so relative days are looked up, not worked out.
    assert "The next 14 days: Saturday 28 November, Sunday 29 November, Monday 30 November," in message
    assert "Friday 11 December." in message
    assert "[a1] (durable) Finds group projects stressful" in message
    assert "[b2] (temporary, until 2026-12-01) Has a statistics exam on 1 December 2026" in message
    assert "<journal>\nGroup meeting went well today.\n</journal>" in message
    assert "<response>\nGlad it went well.\n</response>" in message


def test_cp61_update_call_is_never_sent_the_classifier_label():
    message = update_message([], "Text", "Reply", TODAY)
    for word in ["classifier", "indicator", "Normal", "Anxiety", "Depression", "Suicidal"]:
        assert word not in message


def test_cp61_prompt_keeps_self_harm_and_diagnoses_out_of_memory():
    assert "Never record a mental health condition or a diagnosis." in memory_update.SYSTEM_PROMPT
    assert "Never record thoughts of death, self-harm or suicide" in memory_update.SYSTEM_PROMPT
    # Softer wording was once stored as a fact, so the prompt names it (20 December 2026)
    assert "my family would manage better if I were not here" in memory_update.SYSTEM_PROMPT
    assert "leave it out if unsure" in memory_update.SYSTEM_PROMPT


def test_update_message_with_no_facts_says_so():
    assert "<memory>\nNone yet.\n</memory>" in update_message([], "Text", "Reply", TODAY)


# update_memory: reading, the call and the writes.


class FakeQuery:
    def __init__(self, database, table):
        self.database = database
        self.table = table
        self.operation = None

    def select(self, columns):
        self.operation = ("select", columns)
        return self

    def insert(self, rows):
        self.operation = ("insert", rows)
        return self

    def update(self, values):
        self.operation = ("update", values)
        return self

    def eq(self, column, value):
        return self

    def in_(self, column, values):
        self.operation = (*self.operation, ("in", column, values))
        return self

    def execute(self):
        self.database.operations.append((self.table, self.operation))
        return SimpleNamespace(data=self.database.active if self.operation[0] == "select" else [])


class FakeDatabase:
    def __init__(self, active):
        self.active = active
        self.tokens = []
        self.operations = []

    def connect(self, token):
        self.tokens.append(token)
        return self

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def table(self, name):
        return FakeQuery(self, name)


@pytest.fixture
def setup(monkeypatch):
    def install(active, update):
        database = FakeDatabase(active)
        calls = []

        def fake_generate_json(api_key, system_prompt, user_message, name, schema):
            calls.append((api_key, system_prompt, user_message, name, schema))
            return update

        monkeypatch.setattr(memory_update, "user_db", database.connect)
        monkeypatch.setattr(memory_update, "generate_json", fake_generate_json)
        monkeypatch.setattr(memory_update.clock, "now", lambda: NOW)
        return database, calls

    return install


def run(**changes):
    args = {
        "user": USER, "api_key": "sk-test", "journal_text": "Text",
        "reply": "Reply", "entry_date": TODAY,
    }
    memory_update.update_memory(**{**args, **changes})


def test_req_f308_applies_the_plan_with_the_users_token(setup):
    database, calls = setup(
        [fact("a"), fact("b")],
        result(
            new_facts=[{"fact_text": "Joined a club", "category": "durable", "expires_on": None}],
            archive_ids=["a"],
            reaffirm_ids=["b"],
        ),
    )
    run()
    assert database.tokens and all(t == USER.token for t in database.tokens)  # NF002
    assert calls[0][0] == "sk-test"
    assert database.operations == [
        ("memories", ("select", "id, fact_text, category, updated_at, expires_on")),
        ("memories", ("update", {"status": "historical"}, ("in", "id", ["a"]))),
        ("memories", ("update", {"updated_at": NOW.isoformat()}, ("in", "id", ["b"]))),
        ("memories", ("insert", [
            {"fact_text": "Joined a club", "category": "durable", "expires_on": None, "user_id": USER.id}
        ])),
    ]


def test_mem4_no_write_ever_changes_fact_text(setup):
    database, _ = setup([fact("a")], result(archive_ids=["a"], reaffirm_ids=["a"]))
    run()
    for table, operation in database.operations:
        if operation[0] == "update":
            assert "fact_text" not in operation[1]


def test_mem7_a_failed_update_call_writes_nothing(setup):
    database, _ = setup([fact("a")], None)
    run()
    assert database.operations == [("memories", ("select", "id, fact_text, category, updated_at, expires_on"))]


def test_mem7_an_error_is_logged_not_raised(setup, monkeypatch, caplog):
    setup([fact("a")], result())

    def broken(token):
        raise RuntimeError("database down")

    monkeypatch.setattr(memory_update, "user_db", broken)
    run()  # must not raise
    assert "Memory update skipped" in caplog.text


def test_nothing_to_change_writes_nothing(setup):
    database, _ = setup([fact("a")], result())
    run()
    assert [operation[0] for _, operation in database.operations] == ["select"]
