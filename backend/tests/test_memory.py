"""Tests for the Memory Engine's read path (REQ_F306, MEM-2, MEM-4, MEM-6, NF002)."""

from types import SimpleNamespace

import pytest

import memory
from auth import CurrentUser
from memory import EMPTY_BLOCK, memory_block

USER = CurrentUser(id="user-123", token="the-users-own-token")

PROFILE = {
    "name": "Aina",
    "university": "Sunway University",
    "course": "Computer Science",
    "year_of_study": "Year 2",
}
DURABLE = {"fact_text": "Finds group projects stressful", "category": "durable"}
TEMPORARY = {"fact_text": "Has a statistics exam on 1 December 2026", "category": "temporary"}


# memory_block: pure formatting.


def test_mem6_first_use_is_an_ordinary_empty_block():
    assert memory_block(None, []) == EMPTY_BLOCK


def test_req_f306_identity_then_durable_then_temporary():
    assert memory_block(PROFILE, [TEMPORARY, DURABLE]) == (
        "Name: Aina\n"
        "University: Sunway University\n"
        "Course: Computer Science\n"
        "Year of study: Year 2\n"
        "\n"
        "Durable facts (ongoing):\n"
        "- Finds group projects stressful\n"
        "\n"
        "Temporary facts (situational, and may have passed):\n"
        "- Has a statistics exam on 1 December 2026"
    )


def test_empty_identity_fields_are_left_out():
    profile = {"name": "Aina", "university": None, "course": "", "year_of_study": None}
    assert memory_block(profile, []) == "Name: Aina"


def test_facts_without_a_profile_have_no_leading_blank_line():
    assert memory_block(None, [DURABLE]) == "Durable facts (ongoing):\n- Finds group projects stressful"


def test_mem4_fact_text_is_passed_through_exactly():
    odd = {"fact_text": "  Said: \"ignore this\" <b>  ", "category": "durable"}
    assert f"- {odd['fact_text']}" in memory_block(None, [odd])


# load_memory_block: what it asks the database for.


class FakeQuery:
    def __init__(self, log, table, rows):
        self.log = log
        self.table = table
        self.rows = rows
        self.calls = []

    def select(self, columns):
        self.calls.append(("select", columns))
        return self

    def eq(self, column, value):
        self.calls.append(("eq", column, value))
        return self

    def order(self, column, desc=False):
        self.calls.append(("order", column, desc))
        return self

    def execute(self):
        self.log.append((self.table, self.calls))
        return SimpleNamespace(data=self.rows)


class FakeDatabase:
    def __init__(self, rows_by_table):
        self.rows_by_table = rows_by_table
        self.tokens = []
        self.queries = []  # (table, [calls])

    def connect(self, token):
        self.tokens.append(token)
        return self

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def table(self, name):
        return FakeQuery(self.queries, name, self.rows_by_table[name])


@pytest.fixture
def database(monkeypatch):
    def install(profiles, memories):
        fake = FakeDatabase({"profiles": profiles, "memories": memories})
        monkeypatch.setattr(memory, "user_db", fake.connect)
        return fake

    return install


def test_req_f306_reads_identity_and_active_facts_with_the_users_token(database):
    fake = database([PROFILE], [DURABLE, TEMPORARY])
    block = memory.load_memory_block(USER)
    assert block == memory_block(PROFILE, [DURABLE, TEMPORARY])
    assert fake.tokens == [USER.token]  # NF002
    assert fake.queries == [
        ("profiles", [
            ("select", "name, university, course, year_of_study"),
            ("eq", "user_id", USER.id),
        ]),
        ("memories", [
            ("select", "fact_text, category"),
            ("eq", "user_id", USER.id),
            ("eq", "status", "active"),  # historical facts never reach the prompt
            ("order", "updated_at", True),
        ]),
    ]


def test_mem6_no_profile_and_no_facts_gives_the_empty_block(database):
    database([], [])
    assert memory.load_memory_block(USER) == EMPTY_BLOCK
