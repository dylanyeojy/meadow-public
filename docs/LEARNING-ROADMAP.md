# Learning Roadmap

> **Repo copy, saved 15 October 2026.** The live version is the Learning Roadmap tab of the Claude Doc "Meadow CP2: Decisions and Learning Roadmap" in Claude Chat, which Claude Code cannot read. Paste it again when it changes. Checked against [DECISIONS.md](DECISIONS.md) the same day: the dates and every ruling match.
>
> **This copy adds four things Claude Chat's version is missing**, so paste them back there too: the backend sign-in check and `PATCH /profile` in week 5, which onboarding depends on; the classifier service in weeks 4 and 5, built from the same code as the evaluation; deviations B1 to B3 and D in week 9; and CP-15 in place of Claude Chat's id D5.

> **Weeks 8 to 14 re-planned 23 November 2026** (CP-59) around the official deadlines (CP-57): poster Fri 11 December, report and logbook Thu 24 December, SCAI SPARK Thu 7 January 2027. The feature freeze stays on Sun 6 December (CP-42). Paste this version back into Claude Chat.

Last updated 23 November 2026 · Dylan

Sprint plan from week 3 (12 October) to the presentation. Learn and build in weeks 3 to 9, with the mid-semester break (16 to 22 November) used as a full work week, and freeze on Sun 6 December. The poster is drafted in week 9, approved by Dr Tan, and submitted by Wed 9 December, ahead of the official Fri 11 December deadline. The report is written from 7 December to the SCAI template and submitted with the logbook by Thu 24 December, 11:59 PM. Weeks 13 and 14 prepare the demo for SCAI SPARK on Thu 7 January 2027. The model was tested first: the RQ1 evaluation ran in Python alongside the JavaScript and TypeScript crash course. Write a logbook entry every week, and meet Dr Tan at least twice a month, recording each meeting under "Supervisor's Feedback".

## At a glance

| Week | Dates | Stage | App (TypeScript) | Model and server (Python) | Status |
| --- | --- | --- | --- | --- | --- |
| 3 | 12 to 18 Oct | Start | JavaScript refresher | RQ1 dataset: generation matrix and prompt templates; start generating entries | Model side done: dataset frozen 20 Oct 2026 |
| 4 | 19 to 25 Oct | Learn | TypeScript essentials (`countWords`), then React and Expo basics; create the Expo app; theme, tabs, static login screen | Finish and review the 100 entries; verify the label mapping; run MentalBERT and the zero-shot baseline; compute the metrics | Not started |
| 5 | 26 Oct to 1 Nov | Build | F001 sign-in and onboarding; F002 check-in screens | Backend sign-in check and PATCH /profile; classifier service; distress score and routing with pytest; POST /check-ins; calibration decision (OPEN-9); draft the RQ1 results | Not started |
| 6 | 2 to 8 Nov | Build | F003 and F004: processing, response and crisis screens | LLM response call, fallbacks, static crisis layout | Not started |
| 7 | 9 to 15 Nov | Build | F005 memory screen; F006 Home, Calendar, Day detail, Stats | Memory engine; retry (REQ_F312). Milestone: core loop works end to end | Not started |
| Break | 16 to 22 Nov | Catch-up | Finish anything left from weeks 5 to 7; start F007 if on track | Same | Not started |
| 8 | 23 to 29 Nov | Build | Replace the mock file with real API calls; architecture diagram v1 (report Figure 3.1 and poster) | Routing with pytest, POST /check-ins, classifier service; LLM response and fallbacks; Memory Engine; history endpoints and retry | Not started |
| 9 | 30 Nov to 6 Dec | Build, poster | F007 DASS-21 and F008 settings, reminders, Jest tests, README test map, APK. **Poster diagram, 200-word description and 1.3 objectives to Dr Tan by Thu 3 Dec.** Feature freeze Sun 6 Dec | DASS-21 scoring and AI response | Not started |
| 10 | 7 to 13 Dec | Poster, report | **Poster finished and completion form in by Wed 9 Dec** (deadline Fri 11 Dec). RQ1 results; Chapter 3 into the template with deviations A, B, C and D; Chapter 4 | | Not started |
| 11 | 14 to 20 Dec | Report | Chapters 1 and 2 into the template (objectives, Table 2.1, research gap); Chapter 5, Abstract, appendices; proofread; similarity check | | Not started |
| 12 | 21 to 24 Dec | Submit | Final pass; **report and logbook by Thu 24 Dec, 11:59 PM** | | Not started |
| 13 to 14 | 28 Dec to 6 Jan | Present | Demo script; V&V walkthrough by objective; research gap out loud; venue dry run on the laptop | | Not started |
| SPARK | Thu 7 Jan 2027 | Present | Poster presentation and live demo, Jeffrey Cheah Hall | | |

## Stack and why FastAPI stays Python

Meadow is three separate programs that talk over HTTP and JSON: TypeScript on the phone, Python on every server.

| Part | Language | What it does | Weeks |
| --- | --- | --- | --- |
| App (on the phone) | TypeScript, React Native, Expo | Screens, check-in input, calendar, stats, reminders | 3 to 8 |
| Backend | Python, FastAPI | Routing and safety core, LLM calls, memory engine, database gateway | 5 to 8 |
| Classifier service | Python, Hugging Face Transformers | Runs MentalBERT and returns class probabilities | 3 to 5 |

The app never runs Python. It sends a request such as "here is a check-in" to a FastAPI address and gets JSON back, which any language can do. Python stays on the server because MentalBERT needs it, the CP1 justification for FastAPI still holds, and Dylan already knows Python up to classes and objects.

## How to use Claude while learning

Claude acts as a tutor, not the author of the app.

1. **Write one, then speed up.** You write the first instance of every pattern yourself (the first screen, the first form, the first API call, the first test). Once you can explain it, Claude may help produce the repetitive ones that follow, and you review them.
2. **Always yours:** the distress score and routing logic, the check-in submit flow, and the memory engine rules. These carry the marks and the demo Q&A. For the RQ1 evaluation (CP-29, decided 15 October 2026 in the repo), Claude writes the scripts and explains them; you approve the generation matrix and prompts, review every entry by hand, arrange the second rater, and interpret the results.
3. **Claude may do on request:** project setup, config, EAS and Supabase client setup, navigation skeleton, styling of repeated screens from the design, and test boilerplate.
4. **Hints before answers.** When stuck, ask for a hint first, then the full answer if you still need it.
5. **Explain it back.** After each feature, explain what each part does. This feeds your logbook and presentation Q&A.
6. **Read errors yourself first.** Paste the error with your guess at what it means.

## Weeks 3 to 4 (12 to 25 October): Test the model first, learn alongside

The RQ1 evaluation needs no app, uses Python you already know, and its results feed Chapter 4, so it goes first. Dataset generation is slow manual review work, which pairs well with short bursts of JavaScript and TypeScript study.

**Model (Python), following Section 3.7**

- [x] Environment ready (15 October 2026): `classifier/` in the repo, Python 3.13 venv, PyTorch 2.11 with CUDA on the GTX 1660 Ti, and the model weights downloaded to `classifier/models/`, which mitigates CP1 risk R3
- [x] Week 3: generation matrix (stressor × persona × writing style) and one prompt template per class, in `classifier/evaluation/generation/`
- [x] Week 3: start generating entries one at a time, reviewing each against its class and the keyword rule
- [x] Week 4: finish 100 entries (25 per class, some over 128 tokens); send 5 per class to your second rater. Done 20 October 2026: dataset frozen (CP-36); rater 1 κ = 0.67, rater 2 κ = 0.87 (CP-35)
- [x] Week 4, first: verify the label mapping (CL-10). The model's config leaves its labels unnamed; the model card gives 0 Anxiety, 1 Depression, 2 Normal, 3 Suicidal. Run a few obvious sentences through it and confirm before trusting any result. Done 20 October 2026: 7 of 8 in the card's slots, no swap pattern
- [ ] Week 4: script that loads the model from `classifier/models/` with [Transformers pipelines](https://huggingface.co/docs/transformers/main_classes/pipelines) and classifies every entry. The tokenizer accepts 512 tokens but the model was fine-tuned at 128, so apply the 128-token limit and chunking explicitly (CL-11). Write the chunking and classification as one reusable function in `classifier/`, so the evaluation and the live service in week 5 run exactly the same code (EV-5)
- [ ] Week 4: run the same entries through the zero-shot gpt-4o-mini baseline
- [ ] Week 4: accuracy, macro F1, per-class precision and recall, confusion matrices, and Cohen's Kappa (scikit-learn), saved to `classifier/evaluation/results/` for Chapter 4

**App (TypeScript)**

- [ ] Week 3: JavaScript refresher, [javascript.info](https://javascript.info/) Part 1 chapters 2, 4 and 5.2 to 5.5, plus "Promises, async/await"
- [ ] Week 4: [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html) "The Basics" and "Everyday Types"; write `countWords` in TypeScript. The distress score and routing are Python only, in the backend (CP-16)
- [ ] Week 4: [react.dev Quick Start](https://react.dev/learn) and [Thinking in React](https://react.dev/learn/thinking-in-react), then the [Expo tutorial](https://docs.expo.dev/tutorial/create-your-first-app/). Step one: run `npx create-expo-app@latest app` yourself inside the repo (CP-19). Expo SDK 58 (chosen 26 October 2026 to match Expo Go on the phone) puts routes in `app/src/app/`
- [ ] Week 4: `theme.ts` with the design's own colours, type, shape, space and motion values from `.claude/10-interface-design.md` (CP-41), five bottom tabs ([Expo Router tabs](https://docs.expo.dev/router/advanced/tabs/)), and a static login screen you build yourself

## Weeks 5 to 8 (26 October to 29 November): Build

Four build weeks plus the break week for the whole app, in SRS order. Write tests in the same week as each feature (D2). The core loop must work end to end by the end of week 7; if it doesn't, use the break to finish it and start the cut list immediately.

**Week 5 (26 October to 1 November): F001 and F002, plus the check-in endpoint**

- [ ] Copy the schema and RLS SQL from `.claude/08-database-schema.md` into `supabase/`
- [ ] Sign-in only via [Supabase with Expo React Native](https://supabase.com/docs/guides/getting-started/tutorials/with-expo-react-native) (REQ_F101 to REQ_F104)
- [ ] Onboarding (disclaimer, profile, reminders) saved through the backend, never directly with supabase-js (CP-10; REQ_F105 to REQ_F108)
- [ ] Mood rating, journal with the 10-word gate, template sheet (REQ_F201 to REQ_F206)
- [ ] Python: the backend checks the user's Supabase sign-in token on every request, so row-level security applies (DATA-9). `PATCH /profile` saves the onboarding profile and reminders (`.claude/09-api-contracts.md`); how the profile row is first created is not yet specified, so decide it here (OPEN-10)
- [ ] Python: wrap week 4's classification function as the classifier service, `POST /classify` and `GET /health` (`.claude/09-api-contracts.md`)
- [ ] Python: distress score and routing in the backend, with `pytest` tests for all eight Table 3.2 cases ([pytest](https://docs.pytest.org/en/stable/getting-started.html))
- [ ] Python: FastAPI `POST /check-ins` with Pydantic validation, calling the classifier and routing ([FastAPI tutorial](https://fastapi.tiangolo.com/tutorial/))
- [ ] Decide threshold calibration (OPEN-9) before drafting any results. CP1 Section 3.3.4 forbids calibrating on the evaluation set, yet Table 4.2 activity 8.5 plans exactly that. Record the decision
- [ ] Report: draft the RQ1 results from week 4's outputs

**Week 6 (2 to 8 November): F003 and F004**

- [ ] LLM response call shaped by the route, with the memory block in the prompt (REQ_F306, REQ_F307)
- [ ] Screens 9 to 16: processing, standard, heightened, unavailable, no key, heightened fallback, crisis, static crisis
- [ ] Fixed hotlines and the 999 line; every failure path saves the check-in and fabricates nothing (REQ_F309 to REQ_F311, REQ_F401 to REQ_F406)

**Week 7 (9 to 15 November): F005 and F006**

- [ ] Memory update after each response, insert and archive only (REQ_F308); memory screen with Active and Historical tabs, edit, confirm-delete, and restoring historical facts, which stays in scope (CP-17; REQ_F501 to REQ_F505)
- [ ] Home, Calendar coloured by the user's own rating, Day detail, Stats; retry on entries with no response (REQ_F312)
- [ ] Done when: a full check-in runs on your phone from login to response to saved memory to calendar

**Break week (16 to 22 November): catch-up**

- [ ] Finish anything left from weeks 5 to 7, so the core loop works end to end
- [ ] If on track, start F007 (DASS-21) early

**Week 8 (23 to 29 November): the backend core**

The build plan (CP-42) moved F007, F008 and the freeze into week 9; this week finishes the core loop.

- [ ] Distress score and routing with pytest for all eight Table 3.2 cases (Dylan's); `POST /check-ins`; the classifier service once the MentalBERT decision is in
- [ ] LLM response shaped by the route, fallbacks and the static crisis layout; Memory Engine, insert and archive only; history endpoints and retry (REQ_F312)
- [ ] Replace the mock file with real API calls, screen by screen
- [ ] Architecture diagram v1: one drawing for report Figure 3.1 and, simplified to four labelled boxes, the poster (`docs/poster.md`)
- [ ] Done when: a full check-in runs on your phone from login to response to saved memory to calendar

**Week 9 (30 November to 6 December): F007, F008, the poster draft and freeze**

- [ ] **Poster first:** the four-box diagram, the project description (one paragraph, at most 200 words) and the 1.3 objectives (CP-56), sent to Dr Tan by about **Thu 3 December**
- [ ] DASS-21 questions, doubled scores and bands, AI response that describes and never routes
- [ ] Profile and encrypted API key, log out and delete account, reminders with [Expo Notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)
- [ ] APK through [EAS Build](https://docs.expo.dev/build-reference/apk/); app tests with [Jest](https://docs.expo.dev/develop/unit-testing/)
- [ ] README test map: every requirement ID maps to a test or to demo evidence, and NF001 and NF003 are listed as not validated (CP-15). It feeds the report's 4.4 traceability table and appendix (CP-54) and the demo
- [ ] **Feature freeze, Sun 6 December**

## Weeks 10 to 12 (7 to 24 December): Poster, then the report

The app is frozen from week 10. The report follows the SCAI template (`docs/report-structure.md`). The revision worklist is `13-deviations-from-cp1.md` in the repo, sections A to D plus the template changes in F, not a list rebuilt from memory.

- [ ] **Week 10 (7 to 13 December):** apply Dr Tan's feedback, finish the Canva poster and submit the **Poster Completion Form by Wed 9 December** (official deadline Fri 11 December, 11:59 PM). Then the RQ1 results, and Chapter 3 re-sliced into the template (3.1 to 3.5, Figure 3.1, Table 3.1) while applying A1 to A9, B1 to B4, C1 to C19 and D. A1 revises Section 3.6 against its listed differences; do not claim no Flutter work was done (A5); B1 and B4 redraw figure 3.11; D puts the memory ceiling of 50 and the 60-day expiry into the memory section. Then Chapter 4: 4.1 with the few major deviations only (CP-55), 4.2 with Table 4.1 by objective, 4.3 with Table 4.2 against previous research, 4.4 with the traceability table (CP-54), 4.5 limitations, including that NF001 and NF003 were not validated (CP-15)
- [ ] **Week 11 (14 to 20 December):** Chapters 1 and 2 into the template (1.3 objectives final, 1.4 scope and limitations merged, 2.1 search method, Table 2.1 comparative analysis, 2.4 research gap); Chapter 5, each objective achieved or not with evidence, and each future-work item tied to a 4.5 limitation; Abstract (250 to 300 words) and 5 keywords; appendices with the test map and the GitHub link; full proofread; Turnitin similarity under 20%
- [ ] **Week 12 (21 to 24 December):** final pass, then submit the **report and logbook by Thu 24 December, 11:59 PM**

## Weeks 13 to 14 (28 December to 6 January): Presentation

SCAI SPARK, **Thu 7 January 2027**, Jeffrey Cheah Hall, presented on your own laptop: poster, prototype and results. Marked by two examiners (40%, of which V&V is 12%).

- [ ] Demo script
- [ ] Rehearse the V&V walkthrough organised by objective, with the README test map as the evidence underneath
- [ ] Rehearse saying the research gap out loud
- [ ] Full venue dry run on the laptop

**Demo risk.** The backend and classifier run on the laptop and the phone reaches them over the LAN; the hall Wi-Fi may block device-to-device traffic. Fallback: a phone or laptop hotspot, or an `https` tunnel, tested in the dry run. Mirror the phone onto the laptop so the examiners can see it.

## Cut list

If the build runs late, cut from the top of this list down, and log each cut in the Decisions Log so the report can explain it.

1. Editing and adding motivational quotes (keep a fixed list)
2. Reminder frequency pills and day circles (keep one daily reminder time)
3. Stats time windows (keep two weeks only)
4. DASS-21 history list (show the latest result only)
5. Writing template sheet (REQ_F205 is a Should)
6. Google sign-in (REQ_F102 is a Should; keep email and password)

**Never cut:** every Must requirement in F001 to F005, the safety rules, the static crisis fallback, the RQ1 evaluation, the APK and the test suites.
