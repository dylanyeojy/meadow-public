# Meadow

AI-powered emotional state detection and personalised wellness support for Malaysian university students. Final year Capstone Project, Bachelor of Software Engineering, Sunway University.

Meadow is three programs that talk over HTTP and JSON: a React Native app written in TypeScript with Expo, a FastAPI backend, and a separate service running a fine-tuned MentalBERT classifier. Supabase provides the database and sign-in, and an external LLM writes the responses.

## Where things are

| Path | What |
| --- | --- |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Every decision in the project, with its status, its reasons and where it came from |
| [docs/LEARNING-ROADMAP.md](docs/LEARNING-ROADMAP.md) | The week-by-week plan for learning TypeScript and React while building |
| [docs/cp1/](docs/cp1/00-index.md) | The submitted Capstone 1 proposal, chapter by chapter |
| [.claude/](.claude/README.md) | The specification library: requirements, routing rules, schema, API contracts, interface design and its decision log, and every departure from the proposal |
| [CLAUDE.md](CLAUDE.md) | How AI assistance is used on this project: as a tutor, with the core logic written by hand |
| `app/` | The Expo app (in progress) |
| [backend/](backend/README.md) | The FastAPI backend: routing and safety core, LLM calls, Memory Engine, database gateway |
| [classifier/](classifier/README.md) | The MentalBERT service, and the RQ1 evaluation in `classifier/evaluation/` |
| [assets/](assets/README.md) | Fonts and icons from the design |
| [TESTS.md](TESTS.md) | How to run the three test suites, and every requirement id with the tests or demo that check it |

## Running

Each part has its own setup steps in its README. The tests, and how to run them, are in [TESTS.md](TESTS.md).
