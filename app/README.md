# Meadow app

The Android app: React Native 0.88 with Expo SDK 58, TypeScript and Expo Router. It captures the student's input and draws the responses it receives. It holds no routing, prompt or memory logic, and it reads and writes data only through the backend. The one exception is sign-in, which goes to Supabase Auth directly with supabase-js.

## What is where

| Path | What |
| --- | --- |
| `src/app/` | The screens, one file per route (Expo Router) |
| `src/app/(tabs)/` | The bottom navigation: Home, Calendar, Stats and More, with the check-in as the centre button |
| `src/app/check-in/` | The check-in flow: ratings, journal, processing and response |
| `src/app/onboarding/` | Welcome and disclaimer, profile, reminders |
| `src/app/dass/` | The DASS-21: introduction, questions and results |
| `src/components/` | Shared pieces: buttons, the crisis layout, the trend chart, the month grid, the template sheet, the bottom navigation |
| `src/lib/` | The backend client (`api.ts`), the Supabase client, date helpers and data hooks |
| `src/contexts/` | The signed-in session, and the check-in in progress |
| `src/content/hotlines.ts` | The crisis hotlines, as fixed text |
| `src/theme.ts` | Every colour, font and size. No other file defines a colour, and a test checks this |
| `__tests__/` | The Jest tests |
| `assets/` | Fonts, icons and images |

## Setup

Node.js and npm, from this folder:

```bash
npm install
```

Copy `.env.example` to `.env` and fill it in:

| Setting | What |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | The Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The Supabase publishable key. Never the secret key, since anything starting `EXPO_PUBLIC_` is built into the app |
| `EXPO_PUBLIC_API_URL` | The backend, as the phone sees it. On a physical phone `localhost` is the phone itself, so use the development machine's LAN IP, such as `http://192.168.1.20:8000`, or the server's `https` address |

## Running

```bash
npx expo start
```

Scan the QR code with Expo Go (SDK 58) on an Android phone on the same network. The backend must be running and reachable at `EXPO_PUBLIC_API_URL`.

## Tests

```bash
npm test
```

53 tests with Jest and React Native Testing Library. They cover what only the app enforces, such as the onboarding disclaimer, the 10-word journal minimum, the fixed crisis content and the one-theme-file rule, with the backend replaced by stand-in responses. Every test names the requirement it covers; the full map is in [TESTS.md](../TESTS.md).

## Building the APK

The APK is built in the cloud with EAS Build, so no Android SDK is needed on the machine:

```bash
npx eas build --platform android --profile preview
```

The `preview` profile in `eas.json` builds an installable APK. Its `EXPO_PUBLIC_` settings come from the EAS project's `preview` environment, not from the local `.env`. The package id is `com.dylanyeo.meadow`.
