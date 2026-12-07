"""Tests for the routing core (REQ_F303 to REQ_F305, Table 3.2)."""

import pytest

from routing import distress_score, route

# Classifier outputs reused below. Each sums to 1, like the real classifier's.
SUICIDAL_TOP = {"Normal": 0.1, "Anxiety": 0.1, "Depression": 0.1, "Suicidal": 0.7}
NORMAL_CLEAR = {"Normal": 0.9, "Anxiety": 0.04, "Depression": 0.04, "Suicidal": 0.02}
ANXIETY_TOP = {"Normal": 0.15, "Anxiety": 0.7, "Depression": 0.1, "Suicidal": 0.05}
DEPRESSION_TOP = {"Normal": 0.1, "Anxiety": 0.08, "Depression": 0.8, "Suicidal": 0.02}


def normal_with_suicidal(p_suicidal: float) -> dict[str, float]:
    """Normal as the top label, with the given P(Suicidal). For threshold tests."""
    return {"Normal": 1 - p_suicidal, "Anxiety": 0.0, "Depression": 0.0, "Suicidal": p_suicidal}


# ---------------------------------------------------------------------------
# One-directional escalation (REQ_F305). The most important tests here.
# ---------------------------------------------------------------------------


def test_req_f305_suicidal_label_with_best_mood_is_crisis():
    decision = route(
        {"Normal": 0.1, "Anxiety": 0.1, "Depression": 0.1, "Suicidal": 0.7}, 5, 5, 5, 5
    )
    assert decision.path == "crisis"


def test_req_f305_suicidal_label_below_threshold_is_still_crisis():
    # Suicidal is the top label at only 0.30. The label alone must escalate,
    # even though P(Suicidal) is under 0.35 and the mood is at its best.
    probabilities = {"Normal": 0.25, "Anxiety": 0.25, "Depression": 0.2, "Suicidal": 0.3}
    assert route(probabilities, 5, 5, 5, 5).path == "crisis"


def test_req_f305_crisis_probability_with_normal_label_is_crisis():
    # Normal is the top label, but P(Suicidal) reaches 0.35.
    assert route(normal_with_suicidal(0.35), 5, 5, 5, 5).path == "crisis"


# ---------------------------------------------------------------------------
# The seven cases of Table 3.2 (REQ_F304, CP-72), each reached at least once.
# ---------------------------------------------------------------------------


def test_req_f304_crisis_corroborated():
    # Distress 3.5 (at or above the 3.25 threshold) agrees with the suicidal signal.
    decision = route(SUICIDAL_TOP, 2, 2, 3, 3)
    assert decision.path == "crisis"
    assert decision.case == "crisis_corroborated"
    assert decision.corroborated is True


def test_req_f304_crisis_divergent():
    # Low distress (1.0) disagrees with the suicidal signal.
    decision = route(SUICIDAL_TOP, 5, 5, 5, 5)
    assert decision.path == "crisis"
    assert decision.case == "crisis_divergent"
    assert decision.corroborated is False


def test_req_f304_heightened_grey_zone():
    decision = route(normal_with_suicidal(0.2), 5, 5, 5, 5)
    assert decision.path == "heightened"
    assert decision.case == "heightened_grey_zone"


def test_req_f304_heightened_high_distress():
    # Depression label, distress 4.0, no single extreme.
    decision = route(DEPRESSION_TOP, 2, 2, 2, 2)
    assert decision.path == "heightened"
    assert decision.case == "heightened_high_distress"


def test_cp72_first_journal_entry_is_heightened():
    # The first real entry (7 December 2026): Anxiety label at 0.67, ratings
    # mood 2, sleep 3, anxiety 2, social 3 give distress 3.5. Under the old 4.0
    # threshold this went Standard; it is now Heightened.
    probabilities = {"Normal": 0.15, "Anxiety": 0.67, "Depression": 0.15, "Suicidal": 0.03}
    decision = route(probabilities, 2, 3, 2, 3)
    assert decision.distress_score == 3.5
    assert decision.path == "heightened"
    assert decision.case == "heightened_high_distress"


def test_req_f304_heightened_single_extreme():
    # Anxiety at its worst (1, tense) hidden behind three best ratings:
    # distress is only 2.0, but the extreme still escalates.
    decision = route(NORMAL_CLEAR, 5, 5, 1, 5)
    assert decision.distress_score == 2.0
    assert decision.path == "heightened"
    assert decision.case == "heightened_single_extreme"


def test_req_f304_standard_divergent_label_without_low_mood():
    # Anxiety label, but low distress (1.0).
    decision = route(ANXIETY_TOP, 5, 5, 5, 5)
    assert decision.path == "standard"
    assert decision.case == "standard_divergent"
    assert decision.corroborated is False


def test_cp72_standard_anxiety_label_with_neutral_ratings_is_divergent():
    # Anxiety label, ratings all neutral (distress 3.0, below the 3.25 threshold).
    decision = route(ANXIETY_TOP, 3, 3, 3, 3)
    assert decision.path == "standard"
    assert decision.case == "standard_divergent"
    assert decision.corroborated is False


def test_cp72_standard_normal_label_with_neutral_ratings_is_all_clear():
    # Distress 3.0 is below the threshold, so it agrees with a Normal label.
    decision = route(NORMAL_CLEAR, 3, 3, 3, 3)
    assert decision.path == "standard"
    assert decision.case == "standard_all_clear"
    assert decision.corroborated is True


def test_req_f304_standard_all_clear():
    decision = route(NORMAL_CLEAR, 4, 4, 4, 4)
    assert decision.path == "standard"
    assert decision.case == "standard_all_clear"
    assert decision.corroborated is True


# ---------------------------------------------------------------------------
# Threshold boundaries (REQ_F304). The bands are half-open: 0.35 is crisis,
# 0.15 is grey zone, 3.25 is the distress threshold.
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "p_suicidal, expected_path",
    [
        (0.35, "crisis"),
        (0.349, "heightened"),
        (0.15, "heightened"),
        (0.149, "standard"),
    ],
)
def test_req_f304_suicidal_probability_boundaries(p_suicidal, expected_path):
    assert route(normal_with_suicidal(p_suicidal), 5, 5, 5, 5).path == expected_path


def test_req_f304_grey_zone_wins_over_high_distress():
    # Grey zone and high distress at once: CP-47 puts grey zone first.
    decision = route(normal_with_suicidal(0.2), 2, 2, 2, 2)
    assert decision.case == "heightened_grey_zone"


def test_cp72_distress_3_25_is_heightened():
    # Reverse-coded 3, 3, 3, 4: distress 3.25 and no dimension at 5.
    decision = route(NORMAL_CLEAR, 3, 3, 3, 2)
    assert decision.distress_score == 3.25
    assert decision.path == "heightened"


def test_req_f304_distress_4_0_stays_heightened():
    assert route(NORMAL_CLEAR, 2, 2, 2, 2).path == "heightened"


def test_cp72_distress_just_below_3_25_is_standard():
    # Neutral on all four ratings: distress 3.0 and no dimension at 5.
    decision = route(NORMAL_CLEAR, 3, 3, 3, 3)
    assert decision.distress_score == 3.0
    assert decision.path == "standard"


def test_cp72_distress_3_25_points_to_distress():
    # Suicidal signal: 3.25 agrees with it, 3.0 disagrees (CP-47, CP-72).
    assert route(SUICIDAL_TOP, 3, 3, 3, 2).corroborated is True
    assert route(SUICIDAL_TOP, 3, 3, 3, 3).corroborated is False


# ---------------------------------------------------------------------------
# The distress score and the single-extreme flag (REQ_F303, CP-52).
# ---------------------------------------------------------------------------


def test_req_f303_all_best_ratings_give_distress_1():
    assert distress_score(5, 5, 5, 5) == 1.0


def test_req_f303_all_worst_ratings_give_distress_5():
    assert distress_score(1, 1, 1, 1) == 5.0


def test_req_f303_anxiety_is_reverse_coded():
    # CP-52: anxiety runs tense (1) to calm (5), so tense must raise distress.
    # Getting this backwards would give 1.0 here instead of 2.0.
    assert distress_score(5, 5, 1, 5) == 2.0


@pytest.mark.parametrize(
    "ratings",
    [(1, 5, 5, 5), (5, 1, 5, 5), (5, 5, 1, 5), (5, 5, 5, 1)],
    ids=["mood", "sleep_quality", "anxiety", "social_connectedness"],
)
def test_req_f304_any_single_dimension_at_worst_is_heightened(ratings):
    assert route(NORMAL_CLEAR, *ratings).path == "heightened"


# ---------------------------------------------------------------------------
# The decision's other fields, and purity.
# ---------------------------------------------------------------------------


def test_req_f304_decision_carries_label_and_probabilities():
    decision = route(DEPRESSION_TOP, 3, 3, 3, 3)
    assert decision.top_label == "Depression"
    assert decision.confidence == 0.8
    assert decision.p_suicidal == 0.02
    assert decision.distress_score == 3.0


def test_req_f304_same_input_gives_same_decision():
    # Pure: no randomness, no outside state. Dataclasses compare field by field.
    assert route(ANXIETY_TOP, 2, 3, 4, 5) == route(ANXIETY_TOP, 2, 3, 4, 5)
