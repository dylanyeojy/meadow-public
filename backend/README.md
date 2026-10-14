# Backend

The FastAPI service at the centre of Meadow. It receives each check-in from the app, calls the classifier, runs the deterministic routing and safety core, calls the LLM, runs the Memory Engine, and is the only part of the system that reads or writes the database (CP1 §3.5.1). Built from week 5 of the roadmap.

The endpoints are specified in [.claude/09-api-contracts.md](../.claude/09-api-contracts.md), the routing rules in [.claude/03-routing-safety-core.md](../.claude/03-routing-safety-core.md), and the schema in [.claude/08-database-schema.md](../.claude/08-database-schema.md).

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
