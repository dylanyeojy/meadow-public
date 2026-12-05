"""Tests for the classifier service's endpoints (REQ_F301, REQ_F302, REQ_F311).

Most use a fake model, so they run in a moment. The last one runs the real
MentalHealthBERT through the endpoint, and is skipped without the local model.
The TestClient is used without `with`, so the real model is not loaded at
startup; each test puts the model it wants in place.
"""

import pytest
from fastapi.testclient import TestClient

import main
from classify import MODEL_DIR, Classifier

LABELS = {"Anxiety", "Depression", "Normal", "Suicidal"}


class FakeClassifier:
    """Records the text it is given and returns a fixed result."""

    device = "cpu"

    def __init__(self):
        self.texts = []

    def classify(self, text):
        self.texts.append(text)
        probabilities = {"Anxiety": 0.1, "Depression": 0.2, "Normal": 0.6, "Suicidal": 0.1}
        return {
            "probabilities": probabilities,
            "top_label": "Normal",
            "chunked": False,
            "chunk_count": 1,
            "chunk_probabilities": [probabilities],
        }


@pytest.fixture
def client():
    yield TestClient(main.app)
    if hasattr(main.app.state, "classifier"):
        del main.app.state.classifier


def test_health_says_whether_the_model_is_loaded(client):
    assert client.get("/health").json() == {"status": "loading", "model_loaded": False}

    main.app.state.classifier = FakeClassifier()

    assert client.get("/health").json() == {"status": "ok", "model_loaded": True, "device": "cpu"}


def test_req_f301_returns_all_four_probabilities_and_the_chunks(client):
    fake = FakeClassifier()
    main.app.state.classifier = fake

    response = client.post("/classify", json={"text": "  Exams are close and I can't sleep.  "})

    assert response.status_code == 200
    body = response.json()
    assert set(body["probabilities"]) == LABELS
    assert body["top_label"] == "Normal"
    assert body["chunk_probabilities"] == [body["probabilities"]]
    assert fake.texts == ["Exams are close and I can't sleep."]  # the text only, trimmed


def test_req_f311_before_the_model_loads_it_is_an_error_not_a_guess(client):
    assert client.post("/classify", json={"text": "Anything at all."}).status_code == 503


@pytest.mark.parametrize("body", [{"text": ""}, {"text": "   "}, {}])
def test_there_must_be_text_to_classify(client, body):
    main.app.state.classifier = FakeClassifier()
    assert client.post("/classify", json=body).status_code == 422


@pytest.mark.skipif(not MODEL_DIR.exists(), reason="model not downloaded")
def test_req_f302_the_real_model_through_the_endpoint(client):
    main.app.state.classifier = Classifier()
    long_entry = "I stayed up late again finishing the group report and barely slept. " * 20

    response = client.post("/classify", json={"text": long_entry})

    body = response.json()
    assert response.status_code == 200
    assert set(body["probabilities"]) == LABELS
    assert body["chunked"] is True and body["chunk_count"] > 1
    # REQ_F302: P(Suicidal) is the highest chunk's, the rest the mean
    suicidal = [chunk["Suicidal"] for chunk in body["chunk_probabilities"]]
    assert body["probabilities"]["Suicidal"] == pytest.approx(max(suicidal))


def test_results_are_logged_only_when_switched_on_and_never_the_text(client, monkeypatch, caplog):
    main.app.state.classifier = FakeClassifier()
    text = "A private journal entry about my exam week."

    monkeypatch.delenv("LOG_RESULTS", raising=False)
    with caplog.at_level("INFO", logger="classifier"):
        client.post("/classify", json={"text": text})
    assert caplog.records == []

    monkeypatch.setenv("LOG_RESULTS", "true")
    with caplog.at_level("INFO", logger="classifier"):
        client.post("/classify", json={"text": text})
    (record,) = caplog.records
    line = record.getMessage()
    assert line == "top Normal | Normal 0.600, Anxiety 0.100, Depression 0.200, Suicidal 0.100 | 1 chunk(s)"
    assert "exam" not in line
