# Meadow

AI-powered emotional state detection and personalised wellness support for Malaysian university students.

## Project context

This is a **final year Capstone Project 2 (CP2)** deliverable for a Bachelor of Software Engineering at Sunway University. CP1 (proposal, architecture, SRS, wireframes) is complete and submitted. CP2 is the implementation, testing, results, and discussion phase. Every design decision in this repo traces back to a justification already written in the CP1 proposal, so **do not silently redesign locked decisions** (see "Locked decisions" below). If you think one is wrong, say so and ask before changing it.

CP2 has not been briefed yet, so the exact submission requirements are still unknown. The working goal is to get the app running on a **physical Android phone** via an installable APK. A Flutter app running against a local backend may turn out to be sufficient. Build for the APK path anyway, since it is the stricter target and everything needed for it also covers the simpler case.

Detailed CP1 specifications live in `.claude/` (start with `.claude/README.md`): requirement ids, the eight-case routing matrix, use case flows, the database schema, and the twelve methodology diagrams. The interface is in `.claude/10-interface-design.md`, which also holds the dated **design decision log**, so check there before changing anything visual.

## Stack

| Layer               | Technology                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| Client              | Flutter (Dart), Android target                                                                    |
| Backend             | FastAPI (Python)                                                                                  |
| Database + Auth     | Supabase (Postgres)                                                                               |
| Classifier          | MentalBERT, fine-tuned (`ourafla/mental-health-bert-finetuned`), hosted locally alongside the API |
| Response generation | External LLM API                                                                                  |

## Build and run

**Develop in the browser, ship the APK.** Day-to-day work runs in Chrome for fast reloads. The APK is built once features are implemented and tested. Before release, check on a real Android phone the things the browser cannot show: light status bar icons on the crisis screens, the Android back button, Google sign-in's package and SHA-1 registration, LAN access to the backend, and reminder notifications. In debug builds the app runs inside **DevicePreview**, a phone frame with controls for device, text size, and orientation; release builds leave it out, so the APK never contains it. Override with `--dart-define=DEVICE_PREVIEW=true` or `=false`.

```bash
# Flutter client
flutter pub get
flutter run -d chrome                # day-to-day development, hot reload in the browser, inside DevicePreview
flutter run                          # hot reload on connected device/emulator
flutter build apk --release          # output: build/app/outputs/flutter-apk/app-release.apk
flutter build apk --split-per-abi    # smaller APKs, use arm64-v8a for most modern phones
flutter analyze                      # lint before committing

# Backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Physical device gotcha:** a phone on the same Wi-Fi cannot reach `localhost` or `127.0.0.1`. The API base URL must point at the dev machine's LAN IP (e.g. `http://192.168.x.x:8000`) or a tunnel. Keep the base URL in a single config/env file, never hardcoded across widgets. Android also blocks cleartext HTTP by default on API 28+, so a debug network security config is needed for LAN testing.

## Architecture

A check-in has two components: a **self-reported mood rating** and a **free-text journal entry**. Both are captured together.

Pipeline for each check-in:

1. Journal text goes to the **four-class MentalBERT classifier**: Normal, Anxiety, Depression, Suicidal.
2. Classifier output goes to the **routing safety core**, a deterministic confidence-calibration and routing layer implemented **in FastAPI**. This is rule-based Python. It is never delegated to the LLM. This is a safety-critical component and the deterministic-over-LLM choice is defended at length in the proposal.
3. Routing selects a path (standard, grey zone, crisis). All three paths run through the shared **LLM response layer**, which generates the user-facing reply. The crisis path is a specialisation of the same component, not a separate one.
4. The **Memory Engine** persists facts across sessions and injects relevant ones into the LLM context.

Illustrative default thresholds (tunable during CP2, do not treat as final): crisis 0.35, grey zone 0.15 to 0.35, severe distress composite 4.0. The low crisis threshold deliberately favours recall over precision.

### Memory Engine

Supabase table, one **atomic fact per row**. Columns cover the fact text, `category` (durable / temporary), `status` (active / historical), and timestamps. Updates are **append-and-archive**: a superseded fact is marked historical and a new row is inserted. Never rewrite or mutate existing fact text. There is a soft ceiling on active rows. **No vector database and no RAG.** This was explicitly rejected in the proposal, do not reintroduce it.

### Navigation

Five-item bottom navigation: **Home, Calendar, Check-in, Stats, More**. The DASS-21 periodic assessment lives under More.

## Locked decisions

- **Calendar colour coding is driven by the user's self-reported mood rating, never the classifier label.**
- **Classifier class labels are never surfaced in the UI.** No diagnostic badges, no "Anxiety" chips, nothing that reads as a label applied to the user. DASS-21 severity bands are not classifier output: they score the user's own answers against published cut-offs and are shown on the results screen. They are never written into the memory store.
- **Past entries are read-only.** Once a response exists, the entry cannot be edited. This is for honesty and record integrity.
- **Retry on a failed check-in re-runs the full pipeline** from classifier through LLM. It does not patch a partial result.
- **Crisis path uses a steady, dark forest field** (`crisisField`, `#3A5A45`), with white hotline cards and sage call buttons. Gravity through depth, never through a louder hue: no red, no ochre, no warning iconography, no alert styling. Crisis hotline contacts are the visual hero of that screen, and "If you're in immediate danger, call 999." sits beneath them as plain text rather than a tap target.
- **The stored LLM API key is never returned to the client**, encrypted or otherwise. The profile screen shows a fixed mask with no real characters, and the eye toggle reveals only a key being typed.
- **Quote of the day is computed from date modulo quote count.** It is not stored as a status field or fetched from an API.
- The classifier is **English-only**. Code-switching and Manglish handling is a documented limitation, not a bug to fix.

## Conventions

- **British English** in all user-facing copy, comments, and docs.
- No em dashes anywhere, including UI copy and code comments.
- Keep the routing core pure and unit-testable: input in, decision out, no side effects, no network calls inside it.
- Secrets go in `.env`, never committed. Supabase keys and the LLM API key especially.
- Widgets stay presentational where practical. Pipeline and safety logic belong on the backend.
- **Colours come only from `lib/theme/meadow_colors.dart`.** No hex or `Color(...)` literal anywhere else in `lib/`. The palette is 25 colours with fixed roles, and every text and icon pairing meets WCAG AA; `test/theme/contrast_test.dart` enforces it. To change a colour, change the palette and the spec in `.claude/10-interface-design.md` together.

## When helping

- Ask before adding a dependency, changing the data schema, or altering anything in the routing safety core.
- Prefer small, reviewable changes. This codebase is read by a supervisor and markers, not just by me.
- If a request conflicts with a locked decision above, flag the conflict rather than quietly picking one.
