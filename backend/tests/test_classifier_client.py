"""Tests for the classifier client (REQ_F311).

httpx.post is replaced with a fake, so no request leaves the machine. Any
failure must come back as None, never as a guessed label or an exception.
"""

import httpx
import pytest

import classifier_client
from classifier_client import classify

GOOD_PROBABILITIES = {"Normal": 0.11, "Anxiety": 0.62, "Depression": 0.21, "Suicidal": 0.06}
URL = "http://classifier.test/classify"


def reply(status: int = 200, **body) -> httpx.Response:
    """A response as the classifier would send it."""
    return httpx.Response(status, request=httpx.Request("POST", URL), **body)


def fake_post_returning(response: httpx.Response, calls: list | None = None):
    """A stand-in for httpx.post that records its call and returns `response`."""

    def fake_post(url, json, timeout):
        if calls is not None:
            calls.append({"url": url, "json": json, "timeout": timeout})
        return response

    return fake_post


def fake_post_raising(error: Exception):
    """A stand-in for httpx.post that fails the way a dead network does."""

    def fake_post(url, json, timeout):
        raise error

    return fake_post


def test_returns_the_four_probabilities(monkeypatch):
    body = {"probabilities": GOOD_PROBABILITIES, "top_label": "Anxiety"}
    monkeypatch.setattr(classifier_client.httpx, "post", fake_post_returning(reply(json=body)))
    assert classify("some journal text") == GOOD_PROBABILITIES


def test_sends_the_journal_text_only(monkeypatch):
    # The classifier is sent the text and nothing else: no ratings, no user id.
    calls = []
    body = {"probabilities": GOOD_PROBABILITIES}
    monkeypatch.setattr(classifier_client.httpx, "post", fake_post_returning(reply(json=body), calls))
    classify("some journal text")
    assert calls[0]["url"] == URL
    assert calls[0]["json"] == {"text": "some journal text"}
    assert calls[0]["timeout"] == classifier_client.TIMEOUT_SECONDS


@pytest.mark.parametrize("status", [404, 422, 500, 503])
def test_req_f311_error_status_is_a_failure(monkeypatch, status):
    # Even if an error reply happened to carry probabilities, it is not used.
    body = {"probabilities": GOOD_PROBABILITIES}
    monkeypatch.setattr(classifier_client.httpx, "post", fake_post_returning(reply(status, json=body)))
    assert classify("some journal text") is None


@pytest.mark.parametrize(
    "error",
    [
        httpx.ConnectError("connection refused"),
        httpx.ReadTimeout("timed out"),
    ],
    ids=["service_down", "timeout"],
)
def test_req_f311_network_failure_is_a_failure(monkeypatch, error):
    monkeypatch.setattr(classifier_client.httpx, "post", fake_post_raising(error))
    assert classify("some journal text") is None


def test_req_f311_body_that_is_not_json_is_a_failure(monkeypatch):
    monkeypatch.setattr(classifier_client.httpx, "post", fake_post_returning(reply(text="<html>oops</html>")))
    assert classify("some journal text") is None


def test_req_f311_body_without_probabilities_is_a_failure(monkeypatch):
    monkeypatch.setattr(classifier_client.httpx, "post", fake_post_returning(reply(json={"top_label": "Normal"})))
    assert classify("some journal text") is None


def test_req_f311_missing_class_is_a_failure(monkeypatch):
    # No Suicidal value: routing on this would be unsafe.
    three_classes = {"Normal": 0.5, "Anxiety": 0.3, "Depression": 0.2}
    body = {"probabilities": three_classes}
    monkeypatch.setattr(classifier_client.httpx, "post", fake_post_returning(reply(json=body)))
    assert classify("some journal text") is None


@pytest.mark.parametrize(
    "probabilities",
    [0.5, ["Normal", "Anxiety", "Depression", "Suicidal"]],
    ids=["a_number", "a_list_of_labels"],
)
def test_req_f311_probabilities_of_the_wrong_type_are_a_failure(monkeypatch, probabilities):
    body = {"probabilities": probabilities}
    monkeypatch.setattr(classifier_client.httpx, "post", fake_post_returning(reply(json=body)))
    assert classify("some journal text") is None
