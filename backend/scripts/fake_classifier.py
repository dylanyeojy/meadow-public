"""A stand-in for the classifier service, for development only.

It answers POST /classify in the same shape as the real service, with fixed
probabilities chosen by a marker in the text, so every routing path can be
tried by hand before the real MentalBERT service exists:

    [crisis]  P(Suicidal) 0.70, top label Suicidal
    [grey]    P(Suicidal) 0.20, top label Normal (the grey zone)
    [anxiety] top label Anxiety
    anything else: top label Normal, P(Suicidal) 0.02

Run it from the backend folder, in its own terminal, on the classifier's port:

    .venv/Scripts/python -m uvicorn scripts.fake_classifier:app --port 8001

Stop it with Ctrl+C. It is never used by the tests or the real app.
"""

from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="Fake classifier (development only)")


class ClassifyRequest(BaseModel):
    text: str


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/classify")
def classify(body: ClassifyRequest) -> dict:
    if "[crisis]" in body.text:
        probabilities = {"Normal": 0.1, "Anxiety": 0.1, "Depression": 0.1, "Suicidal": 0.7}
    elif "[grey]" in body.text:
        probabilities = {"Normal": 0.6, "Anxiety": 0.1, "Depression": 0.1, "Suicidal": 0.2}
    elif "[anxiety]" in body.text:
        probabilities = {"Normal": 0.15, "Anxiety": 0.7, "Depression": 0.1, "Suicidal": 0.05}
    else:
        probabilities = {"Normal": 0.9, "Anxiety": 0.04, "Depression": 0.04, "Suicidal": 0.02}

    return {
        "probabilities": probabilities,
        "top_label": max(probabilities, key=probabilities.get),
        "chunked": False,
        "chunk_count": 1,
        "chunk_probabilities": [probabilities],
    }
