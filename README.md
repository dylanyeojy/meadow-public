# Meadow

AI-powered emotional state detection and personalised wellness support for Malaysian university students. Final year Capstone Project, Bachelor of Software Engineering, Sunway University.

Meadow is three programs that talk over HTTP and JSON: a React Native app written in TypeScript with Expo, a FastAPI backend, and a separate service running a fine-tuned MentalBERT classifier. Supabase provides the database and sign-in, and an external LLM writes the responses.

## Where things are

| Path | What |
| --- | --- |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Every decision in the project, with its status and source. Start here |
| [.claude/](.claude/README.md) | The CP1 specification library: requirements, routing rules, schema, API contracts, the interface design with its decision log, and departures from CP1 |
| `app/` | The Expo app (created in week 4 of the roadmap) |
| [backend/](backend/README.md) | The FastAPI backend: routing and safety core, LLM calls, Memory Engine, database gateway |
| [classifier/](classifier/README.md) | The MentalBERT service, and the RQ1 evaluation in `classifier/evaluation/` |
| `assets/` | Fonts and icons from the design, moving into `app/assets/` once the app exists |

The Flutter version of the app that preceded this one is kept at the git tag `flutter-archive`.

## Running

Each part has its own setup steps in its README. The classifier is ready to set up now; the app and backend follow the [roadmap](docs/LEARNING-ROADMAP.md).
