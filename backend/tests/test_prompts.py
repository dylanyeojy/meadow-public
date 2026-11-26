"""Tests for the response prompts (REQ_F307, REQ_F401, REQ_F404, REQ_F406, LLM-2, LLM-3)."""

from datetime import date

import pytest

from prompts import BASE, CASE_TONES, PATH_INSTRUCTIONS, system_prompt, user_message
from routing import route

CASES = {
    "crisis": ["crisis_corroborated", "crisis_divergent"],
    "heightened": ["heightened_grey_zone", "heightened_missed_severity", "heightened_single_extreme"],
    "standard": ["standard_corroborated", "standard_divergent", "standard_all_clear"],
}


def test_every_table_3_2_case_has_a_tone():
    assert set(CASE_TONES) == {case for cases in CASES.values() for case in cases}


@pytest.mark.parametrize(
    "path, case", [(path, case) for path, cases in CASES.items() for case in cases]
)
def test_llm2_one_base_then_the_path_then_the_tone(path, case):
    assert system_prompt(path, case) == "\n\n".join(
        [BASE, PATH_INSTRUCTIONS[path], CASE_TONES[case]]
    )


def test_req_f404_no_prompt_contains_a_hotline_number():
    every_prompt = BASE + "".join(PATH_INSTRUCTIONS.values()) + "".join(CASE_TONES.values())
    for number in ["1800-180-066", "03-7627 2929", "15999", "999"]:
        assert number not in every_prompt


def test_req_f406_only_the_ordinary_paths_ask_for_a_small_idea():
    assert "small, concrete idea" in PATH_INSTRUCTIONS["standard"]
    assert "concrete idea" in PATH_INSTRUCTIONS["heightened"]
    assert "concrete idea" not in PATH_INSTRUCTIONS["crisis"]
    assert "do not give ideas" in PATH_INSTRUCTIONS["crisis"]


def test_llm3_user_message_carries_the_ratings_indicators_memory_and_journal():
    decision = route({"Normal": 0.1, "Anxiety": 0.7, "Depression": 0.15, "Suicidal": 0.05}, 2, 3, 1, 4)
    message = user_message(
        decision, 2, 3, 1, 4, "Exams next week and I cannot sleep at all.", "Name: Aina.", date(2026, 12, 7)
    )
    assert message.startswith("Written on Monday 7 December 2026.")
    assert "- Mood (low to bright): 2" in message
    assert "- Sleep quality (poor to restful): 3" in message
    assert "- Anxiety (tense to calm): 1" in message
    assert "- Social connectedness (alone to connected): 4" in message
    assert "Anxiety, confidence 0.70" in message
    assert "Words and ratings agree: yes" in message
    assert "never mention it: 3.5" in message
    assert "<memory>\nName: Aina.\n</memory>" in message
    assert message.endswith("<journal>\nExams next week and I cannot sleep at all.\n</journal>")
