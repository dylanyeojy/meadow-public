# Backend

The FastAPI service at the centre of Meadow. It receives each check-in from the app, calls the classifier, runs the deterministic routing and safety core, calls the LLM, runs the Memory Engine, and is the only part of the system that reads or writes the database. The design follows the project proposal: the routing rules in Section 3.3.4, the response layer and Memory Engine in Sections 3.3.5 to 3.3.7, the architecture in Section 3.5.1, and the database in Section 3.5.3.

## The rules it follows

- **Routing is deterministic Python, never the LLM.** The routing core is a pure function: input in, decision out, no database or network calls inside it.
- **No response body ever contains** `classification_label`, `class_probabilities`, `distress_score` or `route`. The app is told which screen to draw through `display.kind` and nothing more.
- **A classifier failure never defaults to a route.** The check-in is saved and the app shows "classification unavailable".
- **A failed generation never fabricates a reply.** The crisis hotlines are fixed content, never generated.
- Every check-in is saved, whatever the outcome.
- The backend queries Supabase **with the signed-in user's token**, so row-level security applies. The service role key is used for account deletion only.
- The stored LLM API key is encrypted before it is saved and is never sent back to the app.

## Secrets

Copy `.env.example` to `.env` and fill it in. `.env` is never committed.

## Running

Python 3.13, from this folder:

```bash
py -3.13 -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt
.venv/Scripts/python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

`--host 0.0.0.0` listens on every network interface, so a phone on the same network can reach it at `http://<this machine's LAN IP>:8000`. Check it with `GET /health`, which returns `{"status": "ok"}`. On Windows, the network must be set to Private and port 8000 allowed through the firewall.

The tests, from this folder: `.venv/Scripts/python -m pytest`. They use fakes for Supabase, the classifier and the LLM, so they need no network, database or key. The full map from requirement ids to tests is in [TESTS.md](../TESTS.md).

## Deploying

The backend and the classifier run together on one IP ServerOne cloud server in Singapore (CP-76 in [docs/DECISIONS.md](../docs/DECISIONS.md)). Caddy serves `https://118-107-233-85.sslip.io` and passes requests to the backend on `127.0.0.1:8000`; the classifier listens on `127.0.0.1:8001` and is never public. Both are systemd services that restart on failure and at boot. The configuration files are in [deploy/](../deploy/), and every set-up step, with what it does and why, is in [docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md).

To update the server after pushing:

```bash
ssh meadow
sudo -u meadow git -C /opt/meadow/repo pull
sudo systemctl restart meadow-classifier meadow-backend
```

On the server, `backend/.env` is copied from the laptop with `scp`, keeps the laptop's `KEY_ENCRYPTION_KEY`, and has `LOG_PROMPTS=false`.
