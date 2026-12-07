"""The routing core (REQ_F303 to REQ_F305). Pure: ratings and probabilities in, decision out. No database, network or LLM calls."""

from dataclasses import dataclass

"""The routing result, for the backend only. Never sent to the app."""


@dataclass
class RoutingDecision:
    path: str
    case: str
    corroborated: bool
    distress_score: float
    top_label: str
    confidence: float
    p_suicidal: float


CRISIS_THRESHOLD = 0.35
GREY_ZONE_FLOOR = 0.15
HEIGHTENED_DISTRESS = 3.25
WORST_EXTREME = 5


def reverse_coded(
    mood: int, sleep_quality: int, anxiety: int, social_connectedness: int
) -> list[int]:
    """The four ratings as distress: 6 - value, so 5 is the worst."""
    ratings = [mood, sleep_quality, anxiety, social_connectedness]
    reversed_ratings = [6 - rating for rating in ratings]

    return reversed_ratings


def distress_score(
    mood: int, sleep_quality: int, anxiety: int, social_connectedness: int
) -> float:
    """Mean of the four ratings reverse-coded as 6 - value, from 1 to 5 (REQ_F303)."""
    reversed_ratings = reverse_coded(mood, sleep_quality, anxiety, social_connectedness)

    return sum(reversed_ratings) / len(reversed_ratings)


def has_single_extreme(
    mood: int, sleep_quality: int, anxiety: int, social_connectedness: int
) -> bool:
    """Catches one extreme rating hidden by a mild average."""
    reversed_ratings = reverse_coded(mood, sleep_quality, anxiety, social_connectedness)

    return WORST_EXTREME in reversed_ratings


def choose_path(
    probabilities: dict[str, float],
    mood: int,
    sleep_quality: int,
    anxiety: int,
    social_connectedness: int,
) -> str:
    """Choose the response path: 'crisis', 'heightened' or 'standard' (REQ_F304, REQ_F305). Crisis is checked first, so the mood ratings can never lower it."""

    top_label = max(probabilities, key=probabilities.get)
    p_suicidal = probabilities["Suicidal"]
    score = distress_score(mood, sleep_quality, anxiety, social_connectedness)
    extreme = has_single_extreme(mood, sleep_quality, anxiety, social_connectedness)

    if top_label == "Suicidal" or p_suicidal >= CRISIS_THRESHOLD:
        return "crisis"
    elif (
        score >= HEIGHTENED_DISTRESS
        or extreme is True
        or (GREY_ZONE_FLOOR <= p_suicidal < CRISIS_THRESHOLD)
    ):
        return "heightened"
    else:
        return "standard"


def is_corroborated(probabilities: dict[str, float], score: float) -> bool:
    """True if the classifier and the mood both point to distress, or both point away from it (CP-47)."""

    top_label = max(probabilities, key=probabilities.get)

    classifier_distress = (
        top_label != "Normal" or probabilities["Suicidal"] >= GREY_ZONE_FLOOR
    )
    mood_distress = score >= HEIGHTENED_DISTRESS

    return classifier_distress == mood_distress


def choose_case(
    path: str, top_label: str, p_suicidal: float, score: float, corroborated: bool
) -> str:
    """Which of the seven Table 3.2 cases fired, which sets the reply's tone. Heightened order: grey zone, high distress, single extreme (CP-47, CP-72)."""

    if path == "crisis":
        if corroborated:
            return "crisis_corroborated"
        else:
            return "crisis_divergent"
    elif path == "heightened":
        if GREY_ZONE_FLOOR <= p_suicidal < CRISIS_THRESHOLD:
            return "heightened_grey_zone"
        elif score >= HEIGHTENED_DISTRESS:
            return "heightened_high_distress"
        else:
            return "heightened_single_extreme"
    else:
        # A score at the Heightened threshold never reaches Standard, so the
        # mood never points to distress here: agreement means a Normal label.
        if corroborated:
            return "standard_all_clear"
        else:
            return "standard_divergent"


def route(
    probabilities: dict[str, float],
    mood: int,
    sleep_quality: int,
    anxiety: int,
    social_connectedness: int,
) -> RoutingDecision:
    """Route one check-in (REQ_F303 to REQ_F305). Pure: same input, same output."""

    top_label = max(probabilities, key=probabilities.get)
    p_suicidal = probabilities["Suicidal"]
    score = distress_score(mood, sleep_quality, anxiety, social_connectedness)

    path = choose_path(
        probabilities, mood, sleep_quality, anxiety, social_connectedness
    )
    corroborated = is_corroborated(probabilities, score)
    case = choose_case(path, top_label, p_suicidal, score, corroborated)

    return RoutingDecision(
        path=path,
        case=case,
        corroborated=corroborated,
        distress_score=score,
        top_label=top_label,
        confidence=probabilities[top_label],
        p_suicidal=p_suicidal,
    )
