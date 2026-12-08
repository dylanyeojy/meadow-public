"""The classifier service: MentalHealthBERT over HTTP (REQ_F301, REQ_F302).

The backend calls it and never imports it. It is sent the journal text and
nothing else (no ratings, no user id), and returns all four probabilities,
the top label and every chunk's probabilities, never just a label. Long
entries are chunked by classify.py, the same code the RQ1 evaluation runs
(EV-5). It listens only on this machine (127.0.0.1); only the backend
reaches it, and it stays private on localhost, never tunnelled (CP-73).

    .venv\\Scripts\\python -m uvicorn main:app --port 8001
"""

import logging
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel

from classify import Classifier

load_dotenv()

# Show the result lines in the terminal, beside uvicorn's request lines
logging.basicConfig(level=logging.INFO, format="%(levelname)s:     %(name)s: %(message)s")
log = logging.getLogger("classifier")


def log_results_on() -> bool:
    """True when LOG_RESULTS=true in classifier/.env. Development only.

    Read on every request, so changing .env needs only a restart. Off by
    default, so a server never keeps a record of anyone's results.
    """
    return os.environ.get("LOG_RESULTS", "").strip().lower() == "true"


def log_result(result: dict) -> None:
    """One line per request: the top label, the four probabilities and the chunk count. Never the text."""
    probabilities = result["probabilities"]
    parts = []
    for label in ("Normal", "Anxiety", "Depression", "Suicidal"):
        parts.append(f"{label} {probabilities[label]:.3f}")
    log.info(
        "top %s | %s | %d chunk(s)",
        result["top_label"],
        ", ".join(parts),
        result["chunk_count"],
    )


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
    if log_results_on():
        log_result(result)
    return result
