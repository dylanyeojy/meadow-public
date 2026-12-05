"""The classifier service: MentalHealthBERT over HTTP (REQ_F301, REQ_F302).

The backend calls it and never imports it. It is sent the journal text and
nothing else (no ratings, no user id), and returns all four probabilities,
the top label and every chunk's probabilities, never just a label. Long
entries are chunked by classify.py, the same code the RQ1 evaluation runs
(EV-5). It listens only on this machine (127.0.0.1); only the backend
reaches it, and on the cloud server it stays private (CP-62).

    .venv\\Scripts\\python -m uvicorn main:app --port 8001
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel

from classify import Classifier


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load the model once, before the first request. Startup waits for it."""
    app.state.classifier = Classifier()
    yield


app = FastAPI(title="Meadow classifier", lifespan=lifespan)


class ClassifyRequest(BaseModel):
    text: str


@app.get("/health")
def health(request: Request) -> dict:
    """Whether the model is loaded, and on which device (GPU or CPU)."""
    classifier = getattr(request.app.state, "classifier", None)
    if classifier is None:
        return {"status": "loading", "model_loaded": False}
    return {"status": "ok", "model_loaded": True, "device": classifier.device}


@app.post("/classify")
def classify(body: ClassifyRequest, request: Request) -> dict:
    """The four probabilities for one journal entry (REQ_F301), chunked past 128 tokens (REQ_F302).

    503 if the model is not loaded yet. Any failure reaches the backend as an
    error, which it treats as "classification unavailable" and never as a
    route (REQ_F311).
    """
    text = body.text.strip()
    if not text:
        raise HTTPException(status_code=422, detail="There is no text to classify.")

    classifier = getattr(request.app.state, "classifier", None)
    if classifier is None:
        raise HTTPException(status_code=503, detail="The model is still loading.")

    result = classifier.classify(text)
    return result
