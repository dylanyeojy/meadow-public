# Build plan

The current plan and progress, with a deliverable for every week so nothing is left to the end. Separate from [LEARNING-ROADMAP.md](LEARNING-ROADMAP.md) (what to learn) and [DECISIONS.md](DECISIONS.md) (what was decided). Set 29 October 2026; who builds what revised 3 November 2026 (CP-45, CP-46).

## Headline dates

| Date | Milestone |
| --- | --- |
| **Sun 15 November** | **Front end done.** Every screen built and wired up with fake data |
| **Sun 6 December** | **Feature freeze.** Backend done, connected, tested, and the APK installed on the phone |
| **7 to 24 December** | **The report, in one go**, submitted on or before Thu 24 December (CP-22) |
| From 28 December, dates TBA | Poster, demo and V&V walkthrough |

## How it works

- **Part time.** Other subjects, assignments, internship applications and interviews come first when they must. Weeks are sized for focused work, not full-time hours.
- **The report waits until the freeze**, then gets two and a half weeks of full attention.
- **One logbook entry a week**, written at the end of the week.
- **Front end first** (CP-40): fake data in one mock file shaped like the API contracts, and no routing logic in the app.
- **Six front-end patterns are Dylan's (CP-45)**, marked *(Dylan)* below. Claude builds the other screens, and the empty, offline and loading states (CP-46), for Dylan to review and explain back.
- **The backend comes first for Dylan's time.** The routing core, the check-in submit flow, the Memory Engine rules and the DASS-21 scoring are Dylan's.

**Every Sunday, check the week's deliverables.** If one is missed, carry it into the next week once. If it slips a second time, cut from the [cut list](LEARNING-ROADMAP.md#cut-list), top first, and record the cut in `DECISIONS.md`. **The 6 December freeze never moves**: the report needs the time after it.

## Phase 1: front end

### Week 5, to Sun 1 November: sign-in and onboarding

- [x] Fonts and `theme.ts` (design colours, CP-41)
- [x] Navigation skeleton and the custom bottom bar
- [x] Press-feedback component and the primary button
- [x] Screen 1, login
- [x] Screen 2, register
- [x] Screen 3, onboarding welcome and disclaimer
- [x] Screen 4, onboarding profile
- [x] Screen 5, onboarding reminders (carried into week 6, finished Tue 3 November)

**Done when:** you can open the app, "log in" or "register", walk through onboarding, and land on Home.

### Week 6, 2 to 8 November: the check-in and its responses

- [x] The mock data file, shaped like `.claude/09-api-contracts.md`; its types *(Dylan)*
- [x] Check-in flow state carried across screens 6, 7 and 9, with the 10-word gate *(Dylan)*
- [x] Screen 6, mood rating
- [x] Screen 7, journal entry
- [x] Screen 8, template picker bottom sheet
- [x] Screen 9, processing, with the breathing animation; its fake request *(Dylan)*
- [x] Screens 10 to 16, the response family, as one component with variants: standard *(Dylan)*, then heightened-caution, temporarily unavailable, no key saved, heightened-caution fallback, crisis, and static crisis

**Done when:** Check in runs from the mood rating to any of the seven response screens, using fake responses.

### Week 7, 9 to 15 November: the read side and the More hub

- [x] The four-line chart, one component for Home and Stats, with `react-native-svg` *(Dylan)*
- [x] Screen 17, Home
- [x] Screen 18, Calendar; its month grid *(Dylan)*
- [x] Screen 19, day detail, and 19b, day detail with no AI response
- [x] Screen 20, Stats
- [x] Screen 21, More menu
- [x] Screens 22a, 22 and 27: DASS-21 introduction, assessment and results
- [x] Screen 23, reminders settings
- [x] Screen 24, crisis resources directory
- [x] Screen 25, profile
- [x] Screen 26, memory management
- [x] The empty states from 10, and the offline and loading states (CP-46). *Loading and offline built and approved 17 November; the Home "no API key" panel built the same day, its dismissal kept on the phone with AsyncStorage*
- [x] Every button and link goes somewhere, and the Android back button behaves. *Except the check-in "Try again", which needs the retry call (week 8)*

**Done when:** every screen in the design is reachable on the phone. **Front end done.**

### Alongside the break week: the RQ1 evaluation, by Sun 22 November

The classifier work from the RQ1 chat. Moved from 15 November to the break week (Dylan, 12 November 2026), so week 7 is screens only. The classifier service waits on the supervisor decision on MentalBERT, so it may slip into week 8.

- [x] Tokeniser check (`tokeniser_check.py`) and the sentence-boundary chunking trial (`trial_sentence_chunks.py`)
- [x] The RQ1 workbook (`workbook.py`, `results/rq1-workbook.xlsx`)
- [ ] Test 2: the 100 entries rewritten with GAD-7 and PHQ-9 symptom cues, re-run through MentalBERT, and compared with Test 1
- [ ] Take the results to Dr Tan and record the MentalBERT decision in `DECISIONS.md`

## Phase 2: backend

### Break week, 16 to 22 November: data, sign-in and the check-in pipeline

- [x] Supabase: schema and row-level security from `.claude/08-database-schema.md`. *Run 17 November from `backend/db/schema.sql`, advisors clean; OPEN-3 and OPEN-10 settled the same day*
- [x] Backend skeleton: venv, FastAPI, `GET /health`, reached from the phone over the LAN (21 November)
- [x] Sign-in and register with supabase-js in the app (REQ_F101, REQ_F103, REQ_F104). *22 November; email confirmation off, minimum password 8 on the server. Google sign-in (REQ_F102) waits for the APK; sending a signed-in user without a profile to onboarding needs `GET /profile` (step 5)*
- [x] FastAPI checks the user's token on every request; `PATCH /profile` saves onboarding (REQ_F105 to REQ_F108) (22 November; `GET /profile` returns 404 until the first save; tested through `/docs` with the Authorize button)
- [x] Distress score and routing, with pytest for all eight Table 3.2 cases (Dylan's) (25 November; `backend/routing.py`, 29 tests in `backend/tests/test_routing.py`: all eight cases, the threshold boundaries, anxiety reverse coding, every single extreme, purity)
- [x] `POST /check-ins` with Pydantic validation (25 November; ratings 1 to 5 and the 10-word minimum give 422 before saving; the row is saved first, then classified and routed; a classifier failure leaves the columns empty and returns `classification_unavailable`. Until week 8 every routed entry returns its no-response fallback. Tried with `scripts/fake_classifier.py`, since the real service waits on the MentalBERT decision)
- [ ] Classifier service, `POST /classify` and `GET /health`, once the supervisor decision on MentalBERT is in

**Done when:** a real account signs in, and a check-in is saved and routed by the backend.

### Week 8, 23 to 29 November: responses, memory and history

- [ ] LLM response shaped by the route, with fallbacks and the static crisis layout (REQ_F306, REQ_F309 to REQ_F311, REQ_F401 to REQ_F406)
- [ ] Memory Engine, insert and archive only (REQ_F308, REQ_F501 to REQ_F505)
- [ ] History endpoints for Home, Calendar, day detail and Stats; retry (REQ_F312)
- [ ] Replace the mock file with real API calls, screen by screen

**Done when:** a full check-in runs on the phone, from login to response to saved memory to calendar.

### Week 9, 30 November to 6 December: the rest, tests and the APK

- [ ] DASS-21 scoring *(Dylan)* and its AI response, which never routes
- [ ] Profile, encrypted API key, log out, delete account
- [ ] Reminder notifications
- [ ] App tests with Jest; the README test map with every requirement id
- [ ] APK through EAS Build, installed and checked on the phone (the release checklist in `CLAUDE.md`)
- [ ] Transparent Android autofill highlight (`autofilledHighlight` in the app theme, by a small config plugin). Only visible in the APK, not Expo Go (Dylan, 22 November)

**Done when:** the APK on the phone does everything above. **Feature freeze, Sun 6 December.**

## Phase 3: report, 7 to 24 December

- [ ] 7 to 13 December: the RQ1 results; deviations A1 to A7, B1 to B3, C1 to C13 and D (13); Chapter 4 Results and Discussion
- [ ] 14 to 20 December: Chapter 5, Abstract, appendix with the GitHub link, full proofread
- [ ] 21 to 24 December: final pass and submit

## Progress log

One line a week, written on Sunday.

| Week | What got done | On target? |
| --- | --- | --- |
| 5 | Fonts, theme, navigation, bottom bar, press feedback, primary button, login, register, onboarding 3 and 4; CP-40, CP-41 and CP-43. RQ1 tokeniser check, chunking trial and workbook | Slipped: screen 5 carried into week 6 (first carry) |
| 6 | Screen 5 finished, mock data and types, check-in flow with the 10-word gate, screens 6 to 16 with fake responses, Jest set up; CP-44 to CP-51 | On target: finished overnight on Sun 8 November, nothing carried into week 7 |
| 7 | Chart and month grid (Dylan), screens 17 to 27 with fake data including DASS-21, loading, offline and empty states, every button and the back button; CP-52 and CP-53 | Slipped: the last pass (back button, AI key prompt) finished on Tue 17 November in the break week; RQ1 Test 2 moved to the break week |
