# Meadow

AI-powered emotional state detection and personalised wellness support for Malaysian university students. Final year Capstone Project, Bachelor of Software Engineering, Sunway University.

Meadow is three programs that talk over HTTP and JSON: a React Native app written in TypeScript with Expo, a FastAPI backend, and a separate service running a fine-tuned MentalBERT classifier. Supabase provides the database and sign-in, and an external LLM writes the responses.

## Where things are

| Path | What |
| --- | --- |
| `app/` | The Expo app (in progress) |
| [backend/](backend/README.md) | The FastAPI backend: routing and safety core, LLM calls, Memory Engine, database gateway |
| [classifier/](classifier/README.md) | The MentalBERT service, and the RQ1 evaluation in `classifier/evaluation/` |
| [assets/](assets/README.md) | Fonts and icons from the design |

## Running

Each part has its own setup steps in its README.
