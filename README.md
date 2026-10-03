# Meadow

AI-powered emotional state detection and personalised wellness support for Malaysian university students. Final year Capstone Project, Bachelor of Software Engineering, Sunway University.

A Flutter app for Android, backed by a FastAPI service, Supabase, a fine-tuned MentalBERT classifier, and an external LLM.

## Where things are

| Path | What |
| --- | --- |
| [CLAUDE.md](CLAUDE.md) | The project brief and the locked design decisions |
| [.claude/](.claude/README.md) | The CP1 specification library: requirements, routing, schema, API contracts, and the interface design with its decision log |
| `lib/` | The Flutter app |
| `lib/theme/` | Colours, type, shape, and motion. The only place colours are defined |
| `test/` | Tests |

## Running

```bash
flutter pub get
flutter run            # on a connected Android device or emulator
flutter test
flutter analyze
```
