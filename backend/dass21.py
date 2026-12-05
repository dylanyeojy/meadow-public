"""DASS-21 scoring (DASS-1 to DASS-7). Pure: answers or stored sums in, scores out.

Structurally separate from the MentalBERT pipeline: nothing here is
classified or routed, and no result is ever written to memory. The database
stores the three raw subscale sums (0 to 21); doubling to the DASS-42 scale
(0 to 42) and banding happen on read (DASS-3). The bands are the published
Lovibond and Lovibond (1995) cut-offs: the scoring of the user's own answers,
not classifier output (DASS-4).
"""

# Question numbers, counting from 1 as the published DASS-21 does
DEPRESSION_ITEMS = [3, 5, 10, 13, 16, 17, 21]
ANXIETY_ITEMS = [2, 4, 7, 9, 15, 19, 20]
STRESS_ITEMS = [1, 6, 8, 11, 12, 14, 18]

SUBSCALES = ["depression", "anxiety", "stress"]

# The top doubled score of each band, lowest band first. Anything above the
# last top is extremely severe. The same table is on screen 27's info sheet.
BAND_TOPS = {
    "depression": [(9, "normal"), (13, "mild"), (20, "moderate"), (27, "severe")],
    "anxiety": [(7, "normal"), (9, "mild"), (14, "moderate"), (19, "severe")],
    "stress": [(14, "normal"), (18, "mild"), (25, "moderate"), (33, "severe")],
}

# Bands that show the fixed support chip on screen 27 (DASS-7)
SUPPORT_BANDS = {"severe", "extremely_severe"}


def subscale_sum(answers: list[int], items: list[int]) -> int:
    total = 0
    for item in items:
        total += answers[item - 1]  # question 1 is answers[0]
    return total


def raw_scores(answers: list[int]) -> dict[str, int]:
    """The three raw subscale sums, 0 to 21 each, from the 21 answers in question order."""
    depression = subscale_sum(answers, DEPRESSION_ITEMS)
    anxiety = subscale_sum(answers, ANXIETY_ITEMS)
    stress = subscale_sum(answers, STRESS_ITEMS)
    return {"depression": depression, "anxiety": anxiety, "stress": stress}


def band_for(subscale: str, doubled: int) -> str:
    """The published severity band for a doubled score on one subscale."""
    for top, band in BAND_TOPS[subscale]:
        if doubled <= top:
            return band
    return "extremely_severe"


def scored(raw: dict[str, int]) -> dict[str, dict]:
    """Each subscale's doubled score (0 to 42) and band, from the raw sums."""
    result = {}
    for subscale in SUBSCALES:
        doubled = raw[subscale] * 2
        result[subscale] = {"score": doubled, "band": band_for(subscale, doubled)}
    return result


def show_support(scores: dict[str, dict]) -> bool:
    """True when any subscale is severe or extremely severe (DASS-7)."""
    for subscale in SUBSCALES:
        if scores[subscale]["band"] in SUPPORT_BANDS:
            return True
    return False
