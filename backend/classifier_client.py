"""Calls the classifier service over HTTP. It is sent the journal text only: no ratings, no user id."""

import os

import httpx
from dotenv import load_dotenv

load_dotenv()
CLASSIFIER_URL = os.environ["CLASSIFIER_URL"]
TIMEOUT_SECONDS = 5.0
LABELS = {"Normal", "Anxiety", "Depression", "Suicidal"}


def classify(journal_text: str) -> dict[str, float] | None:
    """The four probabilities, or None on any failure. Never a guessed label (REQ_F311)."""
    try:
        response = httpx.post(
            f"{CLASSIFIER_URL}/classify",
            json={"text": journal_text},
            timeout=TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        probabilities = response.json()["probabilities"]

        if not isinstance(probabilities, dict):
            raise ValueError

        if set(probabilities) != LABELS:
            return None
        else:
            return probabilities

    except (httpx.HTTPError, ValueError, KeyError):
        return None
