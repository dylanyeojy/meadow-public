# Backend

The FastAPI service at the centre of Meadow. It receives each check-in from the app, calls the classifier, runs the deterministic routing and safety core, calls the language model, runs the Memory Engine, and is the only part of the system that reads or writes the database.

## What is where

| File | What |
| --- | --- |
| `main.py` | The endpoints, and the check-in pipeline: save, classify, route, generate, update memory |
| `routing.py` | The routing core: the distress score and the three paths. A pure function, with no database or network calls |
| `prompts.py` | The response prompts for each path, with the shared rules every response follows |
| `llm_client.py` | Calls to Gemini or OpenAI with the student's own key, and how their failures are handled |
| `memory.py`, `memory_update.py` | The Memory Engine: reading facts into the prompt, and inserting, archiving or reaffirming them after a response |
| `classifier_client.py` | The call to the classifier service |
| `dass21.py` | DASS-21 scoring, bands and its AI response. Kept apart from the check-in pipeline |
| `api_key.py` | Encrypting and decrypting the stored API key |
| `auth.py`, `supabase_clients.py` | Checking the student's sign-in token, and querying Supabase with it |
| `quotes.py`, `clock.py` | Quotes, and the date in Malaysia time |
| `db/schema.sql` | The database: five tables, each with row-level security |
| `scripts/` | Development helpers: a stand-in classifier, a sign-in token for testing, and a check for an LLM key |
| `tests/` | The pytest suite |

## How a check-in is handled

1. The check-in is saved first, so it is kept whatever happens next.
2. The journal text goes to the classifier, which returns the probability of each of its four classes.
3. The routing core combines those with the four ratings. The distress score is the mean of the four ratings, each reverse-coded as 6 minus the value. A check-in goes to **Crisis** if the top class is Suicidal or its probability is 0.35 or above; to **Heightened-caution** if the distress score is 3.25 or above, any rating is at its worst, or the probability of Suicidal is at least 0.15; and otherwise to **Standard**. The ratings can raise the path but never lower it.
4. The language model writes the response in the tone of its path. On the Crisis path, the two hotlines are added as fixed text.
5. After the response is shown, a background call updates the student's stored facts.

## The rules it follows

- **Routing is deterministic Python, never the language model.**
- **No response body ever contains** the classification label, the probabilities, the distress score or the route. The app is told which screen to draw and nothing more.
- **A classifier failure never defaults to a route.** The check-in is saved and the app shows a general "try again" screen.
- **A failed generation never makes up a reply.** On the Crisis path, a fixed layout with the hotlines is shown instead. When the provider is busy, the student can generate the response later.
- **Memory stores one fact per row**, and the language model never rewrites a stored fact. It never stores thoughts of self-harm or any diagnosis, and it is never sent the classification.
- The backend queries Supabase **with the signed-in student's token**, so row-level security applies. The secret key is used only to delete an account.
- The stored LLM API key is encrypted before it is saved and is never sent back to the app.

## Setup

Python 3.13, from this folder:

```bash
py -3.13 -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt
```

Copy `.env.example` to `.env` and fill it in. It needs the Supabase URL and keys, the classifier's address (`CLASSIFIER_URL`), and a key for encrypting stored API keys (`KEY_ENCRYPTION_KEY`). `.env` is never committed.

## Running

```bash
.venv/Scripts/python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

`--host 0.0.0.0` lets a phone on the same network reach it at `http://<this machine's LAN IP>:8000`. Check it with `GET /health`, which returns `{"status": "ok"}`. The classifier service must be running too, or the stand-in, `scripts/fake_classifier.py`, on the same port.

## Tests

```bash
.venv/Scripts/python -m pytest
```

330 tests. They replace Supabase, the classifier and the language model with stand-ins that can return any answer or fail, so they need no network, database or key. Every test names the requirement it covers; the full map is in [TESTS.md](../TESTS.md).

## Deploying

The backend and the classifier run together on one cloud server. Caddy serves `https://118-107-233-85.sslip.io` and passes requests to the backend on `127.0.0.1:8000`; the classifier listens on `127.0.0.1:8001` and is never public. Both run as systemd services that restart on failure and at boot. The configuration files are in [deploy/](../deploy/), and every step is explained in [docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md).
