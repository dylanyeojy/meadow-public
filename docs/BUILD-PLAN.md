# Build plan

The current plan and progress, with a deliverable for every week so nothing is left to the end. Separate from [LEARNING-ROADMAP.md](LEARNING-ROADMAP.md) (what to learn) and [DECISIONS.md](DECISIONS.md) (what was decided). Set 29 October 2026; who builds what revised 3 November 2026 (CP-45, CP-46); weeks 8 to 14 re-planned 23 November 2026 around the official deadlines (CP-57, CP-59).

## Headline dates

| Date | Milestone |
| --- | --- |
| **Sun 15 November** | **Front end done.** Every screen built and wired up with fake data |
| Thu 3 December | Poster diagram, description and 1.3 objectives sent to Dr Tan for approval |
| **Sun 6 December** | **Feature freeze.** Backend done, connected, tested, and the APK installed on the phone |
| Wed 9 December | Poster finished in Canva and the Poster Completion Form submitted (own buffer) |
| **Fri 11 December, 11:59 PM** | **Poster deadline** (official, CP-57) |
| **Thu 24 December, 11:59 PM** | **Report and logbook deadline** (official, CP-57) |
| **Thu 7 January 2027** | **SCAI SPARK**, Jeffrey Cheah Hall: poster, live demo and results on your own laptop |

## How it works

- **Part time.** Other subjects, assignments, internship applications and interviews come first when they must. Weeks are sized for focused work, not full-time hours.
- **The report waits until the freeze**, then gets two and a half weeks, shared with finishing the poster in its first days.
- **One logbook entry a week**, written at the end of the week; 10 or more in all, every decision justified, due with the report.
- **Meet Dr Tan at least twice a month**, and record each meeting in that week's "Supervisor's Feedback" field (CP-57).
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
- [x] Test 2: the 100 entries rewritten with GAD-7 and PHQ-9 symptom cues, re-run through MentalBERT, and compared with Test 1 (21 November; `test2/edit.py`, the "test 2" sheets in the workbook)
- [x] Test 3 (EV-12): the same entries in GAD-7 and PHQ-9 wording, item 9 for Suicidal (23 November; `test3/edit.py`, the "test 3" sheets)
- [x] Take the results to Dr Tan and record the MentalBERT decision in `DECISIONS.md` (26 November: MentalBERT stays, EV-11 stands, the safety gap goes to future work as SA-15, GPT-5.4 is reported as EV-15)
- [x] Test 4 (EV-14): the model on its author's own test set, truncated and rule A, with a leakage check (26 November; `test4/run.py`)
- [ ] Test 4 analysis for Dr Tan, then a follow-up meeting on how RQ1 goes into the report

## Phase 2: backend

### Break week, 16 to 22 November: data, sign-in and the check-in pipeline

- [x] Supabase: schema and row-level security from `.claude/08-database-schema.md`. *Run 17 November from `backend/db/schema.sql`, advisors clean; OPEN-3 and OPEN-10 settled the same day*
- [x] Backend skeleton: venv, FastAPI, `GET /health`, reached from the phone over the LAN (21 November)
- [x] Sign-in and register with supabase-js in the app (REQ_F101, REQ_F103, REQ_F104). *22 November; email confirmation off, minimum password 8 on the server. Google sign-in (REQ_F102) cut on 26 November (CP-60); sending a signed-in user without a profile to onboarding needs `GET /profile` (step 5)*
- [x] FastAPI checks the user's token on every request; `PATCH /profile` saves onboarding (REQ_F105 to REQ_F108) (22 November; `GET /profile` returns 404 until the first save; tested through `/docs` with the Authorize button)
- [x] Distress score and routing, with pytest for all eight Table 3.2 cases (Dylan's) (25 November; `backend/routing.py`, 29 tests in `backend/tests/test_routing.py`: all eight cases, the threshold boundaries, anxiety reverse coding, every single extreme, purity)
- [x] `POST /check-ins` with Pydantic validation (25 November; ratings 1 to 5 and the 10-word minimum give 422 before saving; the row is saved first, then classified and routed; a classifier failure leaves the columns empty and returns `classification_unavailable`. Until week 8 every routed entry returns its no-response fallback. Tried with `scripts/fake_classifier.py`, since the real service waits on the MentalBERT decision)
- [ ] Classifier service, `POST /classify` and `GET /health`, once the supervisor decision on MentalBERT is in

**Done when:** a real account signs in, and a check-in is saved and routed by the backend.

### Week 8, 23 to 29 November: responses, memory and history

- [x] LLM response shaped by the route, with fallbacks and the static crisis layout (REQ_F306, REQ_F309 to REQ_F311, REQ_F401 to REQ_F406) *(40 to 80 words; the crisis reply names one thing the user wrote)*
- [x] Memory Engine, insert and archive only (REQ_F308, REQ_F501 to REQ_F505) *(the write path: insert, archive and reaffirm after every reply, CP-61. The Memory screen's endpoints carried into week 9)*
- [x] History endpoints for Home, Calendar, day detail and Stats; retry (REQ_F312) *(plus delete, F006)*
- [ ] Replace the mock file with real API calls, screen by screen *(check-in, retry, history, day detail and the profile done by 1 December; memories, DASS-21 and quotes left)*
- [x] Architecture diagram, first version: one drawing for report Figure 3.1 and, simplified to four boxes, the poster ([poster.md](poster.md)) *(Figure 3.1 version done 1 December, with the cloud server of CP-62; the four-box poster version is in week 9)*

**Done when:** a full check-in runs on the phone, from login to response to saved memory to calendar.

### Week 9, 30 November to 6 December: the rest, tests and the APK

- [ ] Memory screen endpoints and wiring: list, edit, archive, restore, delete (REQ_F501 to REQ_F505) *(carried from week 8)*
- [ ] DASS-21 scoring *(Dylan)* and its AI response, which never routes
- [ ] Profile, encrypted API key, log out, delete account *(sign-in gate, onboarding saves, profile and reminders saving, and log out done 1 December; the encrypted API key 4 December; delete account left)*
- ~~Reminder notifications~~ *Cut 26 November (CP-60). The settings still save; for the demo, label or hide them*
- [x] Hide the Google sign-in button on login and register (CP-60) *(1 December, behind a flag)*
- [x] App tests with Jest; the README test map with every requirement id *(4 December: 24 Jest tests, and [TESTS.md](../TESTS.md) maps all 272 tests and the demo items to requirement ids. DASS-21 tests come with its scoring)*
- [ ] Cloud server (CP-62): IP ServerOne C2 running the backend and the classifier, `https` on a fixed domain, classifier private. Before the APK, so it is built with the permanent URL
- [ ] APK through EAS Build, installed and checked on the phone (the release checklist in `CLAUDE.md`)
- [ ] Transparent Android autofill highlight (`autofilledHighlight` in the app theme, by a small config plugin). Only visible in the APK, not Expo Go (Dylan, 22 November)
- [ ] Poster first: the diagram simplified to four boxes, the description (at most 200 words) and the 1.3 objectives (CP-56), sent to Dr Tan by about **Thu 3 December**

**Done when:** the APK on the phone does everything above, and the poster draft is with Dr Tan. **Feature freeze, Sun 6 December.**

## Phase 3: poster and report, 7 to 24 December

The report follows the SCAI template: [report-structure.md](report-structure.md). The revision worklist is `.claude/13-deviations-from-cp1.md`, sections A to D and the template changes in F.

### Week 10, 7 to 13 December

- [ ] Apply Dr Tan's feedback, fill both poster areas in Canva, and submit the **Poster Completion Form by Wed 9 December** (official deadline Fri 11 December)
- [ ] The RQ1 results
- [ ] Deviations A1 to A9, B1 to B4, C1 to C19 and D, applied while re-slicing Chapter 3 into the template (3.1 to 3.5, Figure 3.1, Table 3.1)
- [ ] Chapter 4: 4.1 with the few major deviations (CP-55), 4.2 with Table 4.1, 4.3 with Table 4.2, 4.4 with the traceability table (CP-54), 4.5

### Week 11, 14 to 20 December

- [ ] Chapters 1 and 2 into the template: 1.3 objectives final, 1.4 merged, 2.1 search method, Table 2.1, 2.4 research gap
- [ ] Chapter 5, the Abstract and keywords, appendices with the test map and the GitHub link
- [ ] Full proofread and the Turnitin similarity check (under 20%)

### Week 12, 21 to 24 December

- [ ] Final pass; submit the **report and logbook by Thu 24 December, 11:59 PM**

## Phase 4: presentation, 28 December to 6 January

- [ ] Demo script
- [ ] Rehearse the V&V walkthrough, organised by objective, with the README test map underneath
- [ ] Rehearse saying the research gap out loud
- [ ] Full dry run on the laptop as it will be at the venue, including the network fallback below

## Demo risks

| Risk | Plan |
| --- | --- |
| The phone cannot reach the backend. Jeffrey Cheah Hall Wi-Fi may block device-to-device traffic | The backend and classifier run on the cloud server (CP-62), so the APK needs only internet, on Wi-Fi or mobile data. Fallback: the laptop setup on a phone hotspot, with Expo Go. Test both in the dry run |
| The cloud server is down or its credit runs out | Check it the day before. The RM600 credit covers C2 for its whole six-month validity, past 7 January |
| Examiners cannot see the phone screen | Mirror the phone onto the laptop (scrcpy is installed) |
| No API key or the LLM provider fails on the day | The static crisis layout and fallbacks are part of the demo anyway; keep a stored key with credit |

## Progress log

One line a week, written on Sunday.

| Week | What got done | On target? |
| --- | --- | --- |
| 5 | Fonts, theme, navigation, bottom bar, press feedback, primary button, login, register, onboarding 3 and 4; CP-40, CP-41 and CP-43. RQ1 tokeniser check, chunking trial and workbook | Slipped: screen 5 carried into week 6 (first carry) |
| 6 | Screen 5 finished, mock data and types, check-in flow with the 10-word gate, screens 6 to 16 with fake responses, Jest set up; CP-44 to CP-51 | On target: finished overnight on Sun 8 November, nothing carried into week 7 |
| 7 | Chart and month grid (Dylan), screens 17 to 27 with fake data including DASS-21, loading, offline and empty states, every button and the back button; CP-52 and CP-53 | Slipped: the last pass (back button, AI key prompt) finished on Tue 17 November in the break week; RQ1 Test 2 moved to the break week |
| 8 | LLM responses on all three paths, the Memory Engine write path, history endpoints with retry and delete, and the check-in and history screens on real data; CP-61 | Slipped: the Memory screen endpoints, the remaining mocks and the architecture diagram carried into week 9 |
