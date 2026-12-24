# Meadow

An AI mental wellness app for Malaysian university students. Each day the student does a short check-in: four mood ratings and a journal entry. A fine-tuned MentalBERT classifier reads the entry, fixed rules in the backend decide how Meadow should respond, a language model writes the response, and a Memory Engine keeps short notes so later responses can be more personal.

Final year Capstone Project for the Bachelor of Software Engineering at Sunway University, by Dylan Yeo, 2026.

## What it does

- **Daily check-in.** Four ratings from 1 to 5 (mood, sleep quality, anxiety, social connectedness) and a journal entry of at least 10 words, written free-form or from a template. One check-in a day.
- **Three response paths.** Every check-in is routed to Standard, Heightened-caution or Crisis, and the AI response is written in the tone that path needs.
- **Crisis support.** On the Crisis path, two 24-hour hotlines appear as fixed text: MIASA Crisis Helpline (1800-180-066) and Befrienders KL (03-7627 2929). A crisis directory is reachable from More at any time.
- **Memory.** After each response, the Memory Engine stores short facts about the student, one per row. The student can view, edit, archive, restore and delete them.
- **History.** Home shows a two-week mood trend, the Calendar colours each day from the student's own ratings, and Stats shows longer trends.
- **DASS-21.** A separate self-assessment under More, with its scores, bands and an AI response that describes the results. It never affects routing or memory.

## How it fits together

Meadow is three programs that talk over HTTP and JSON.

| Path | What |
| --- | --- |
| [app/](app/README.md) | The Android app: React Native with Expo, TypeScript and Expo Router |
| [backend/](backend/README.md) | The FastAPI backend: routing and safety core, LLM calls, Memory Engine, and the only part that touches the database |
| [classifier/](classifier/README.md) | The classifier service, running MentalHealthBERT (`ourafla/mental-health-bert-finetuned`), and the RQ1 evaluation of how well it reads journal-style text |
| [deploy/](deploy/) | The server configuration: Caddy and the two systemd services |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | How the cloud server was set up, and how to update it |
| [docs/diagrams/](docs/diagrams/README.md) | The architecture, database, use case, activity and state diagrams, with the Visual Paradigm project file |
| [assets/](assets/README.md) | The design's original fonts and icons |
| [TESTS.md](TESTS.md) | How to run the tests, and every requirement with the tests or demonstration that check it |

Supabase provides the database and sign-in, with row-level security on every table. The language model is an external API, called with the student's own key: Gemini 4 Hydrogen by default, or `gpt-4o-mini` with an OpenAI key. The backend and the classifier run on one cloud server, and the app is installed on the phone as an APK.

## Safety by design

- **Routing is deterministic code. The language model never decides how Meadow responds.**
- **No classification label, score or risk value is ever shown to the student**, and none is sent to the app.
- **Crisis hotlines are fixed content, never generated**, and stay reachable with or without an API key.
- **A failed classification or generation never makes up an answer.** Every check-in is saved whatever happens.
- **The stored API key is encrypted** and is never sent back to the app.

## Running it

Each part has its own setup steps in its README: start the [classifier](classifier/README.md), then the [backend](backend/README.md), then the [app](app/README.md). Secrets go in a `.env` file in each part, which is never committed; each has an `.env.example` listing what it needs.

## Tests

407 automated tests across the three parts: 330 for the backend, 24 for the classifier and 53 for the app. Each test names the requirement it covers. [TESTS.md](TESTS.md) explains how to run them and maps every requirement to its tests.

## The RQ1 evaluation

The project also measured how well the classifier reads private, student-style journal writing. The 100-entry synthetic dataset, the prompts that generated it, the evaluation scripts and the results are in [classifier/evaluation/](classifier/evaluation/README.md).

## What is not here

The report, the proposal, the logbooks, the planning documents and the university's documents are kept private, as are the second raters' rating sheets and one results workbook. They have been removed from this repository's history, so a few older commits mention files that are not here.

## Licence

No licence is granted. This is assessed coursework: you are welcome to read the code, but please do not copy or reuse it.
