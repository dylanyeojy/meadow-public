# Build plan

The current plan and progress, with a deliverable for every week so nothing is left to the end. Separate from [LEARNING-ROADMAP.md](LEARNING-ROADMAP.md) (what to learn) and [DECISIONS.md](DECISIONS.md) (what was decided). Set 29 October 2026.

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
- **Write one, then speed up.** Dylan builds the first screen of each pattern; Claude may style the repeated ones for Dylan to review.

**Every Sunday, check the week's deliverables.** If one is missed, carry it into the next week once. If it slips a second time, cut from the [cut list](LEARNING-ROADMAP.md#cut-list), top first, and record the cut in `DECISIONS.md`. **The 6 December freeze never moves**: the report needs the time after it.

## Phase 1: front end

### Week 5, to Sun 1 November: sign-in and onboarding

- [x] Fonts and `theme.ts` (design colours, CP-41)
- [x] Navigation skeleton and the custom bottom bar
- [ ] Press-feedback component and the primary button
- [x] Screen 1, login
- [ ] Screen 2, register
- [ ] Screen 3, onboarding welcome and disclaimer
- [ ] Screen 4, onboarding profile
- [ ] Screen 5, onboarding reminders

**Done when:** you can open the app, "log in" or "register", walk through onboarding, and land on Home.

### Week 6, 2 to 8 November: the check-in and its responses

- [ ] The mock data file, shaped like `.claude/09-api-contracts.md`
- [ ] Screen 6, mood rating
- [ ] Screen 7, journal entry, with the 10-word gate
- [ ] Screen 8, template picker bottom sheet
- [ ] Screen 9, processing, with the breathing animation
- [ ] Screens 10 to 16, the response family, as one component with variants: standard, heightened-caution, temporarily unavailable, no key saved, heightened-caution fallback, crisis, and static crisis

**Done when:** Check in runs from the mood rating to any of the seven response screens, using fake responses.

### Week 7, 9 to 15 November: the read side and the More hub

- [ ] Screen 17, Home
- [ ] Screen 18, Calendar
- [ ] Screen 19, day detail, and 19b, day detail with no AI response
- [ ] Screen 20, Stats
- [ ] Screen 21, More menu
- [ ] Screens 22a, 22 and 27: DASS-21 introduction, assessment and results
- [ ] Screen 23, reminders settings
- [ ] Screen 24, crisis resources directory
- [ ] Screen 25, profile
- [ ] Screen 26, memory management
- [ ] The empty states from 10
- [ ] Every button and link goes somewhere, and the Android back button behaves

**Done when:** every screen in the design is reachable on the phone. **Front end done.**

## Phase 2: backend

### Break week, 16 to 22 November: data, sign-in and the check-in pipeline

- [ ] Supabase: schema and row-level security from `.claude/08-database-schema.md`
- [ ] Sign-in and register with supabase-js in the app (REQ_F101 to REQ_F104)
- [ ] FastAPI checks the user's token on every request; `PATCH /profile` saves onboarding (REQ_F105 to REQ_F108)
- [ ] Distress score and routing, with pytest for all eight Table 3.2 cases (Dylan's)
- [ ] `POST /check-ins` with Pydantic validation
- [ ] Classifier service, `POST /classify` and `GET /health`, once the supervisor decision on MentalBERT is in

**Done when:** a real account signs in, and a check-in is saved and routed by the backend.

### Week 8, 23 to 29 November: responses, memory and history

- [ ] LLM response shaped by the route, with fallbacks and the static crisis layout (REQ_F306, REQ_F309 to REQ_F311, REQ_F401 to REQ_F406)
- [ ] Memory Engine, insert and archive only (REQ_F308, REQ_F501 to REQ_F505)
- [ ] History endpoints for Home, Calendar, day detail and Stats; retry (REQ_F312)
- [ ] Replace the mock file with real API calls, screen by screen

**Done when:** a full check-in runs on the phone, from login to response to saved memory to calendar.

### Week 9, 30 November to 6 December: the rest, tests and the APK

- [ ] DASS-21 scoring and its AI response, which never routes
- [ ] Profile, encrypted API key, log out, delete account
- [ ] Reminder notifications
- [ ] App tests with Jest; the README test map with every requirement id
- [ ] APK through EAS Build, installed and checked on the phone (the release checklist in `CLAUDE.md`)

**Done when:** the APK on the phone does everything above. **Feature freeze, Sun 6 December.**

## Phase 3: report, 7 to 24 December

- [ ] 7 to 13 December: the RQ1 results; deviations A1 to A7, B1 to B3, C1 to C13 and D (13); Chapter 4 Results and Discussion
- [ ] 14 to 20 December: Chapter 5, Abstract, appendix with the GitHub link, full proofread
- [ ] 21 to 24 December: final pass and submit

## Progress log

One line a week, written on Sunday.

| Week | What got done | On target? |
| --- | --- | --- |
| 5 | Fonts, theme, navigation, bottom bar; CP-40 and CP-41 | In progress |
