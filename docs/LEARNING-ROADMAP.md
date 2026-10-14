# Learning Roadmap

> **Repo copy, saved 15 October 2026.** The live version is the Learning Roadmap tab of the Claude Doc "Meadow CP2: Decisions and Learning Roadmap" in Claude Chat, which Claude Code cannot read. Paste it again when it changes. The text below is unchanged from the original, except that these rulings in [DECISIONS.md](DECISIONS.md) override it:
>
> - **Week 4:** write `countWords` only. The distress score and routing are written in Python only, in the backend (CP-16).
> - **Week 5:** follow the Supabase Expo tutorial for sign-in only. Onboarding saves the profile through the backend, never directly with supabase-js (CP-10).
> - **Week 5:** the endpoint is `POST /check-ins`, plural, per `.claude/09-api-contracts.md` (API-7).
> - **Cut list:** item 5, restoring historical memories, is not cut (CP-17). "Decisions Log" means [DECISIONS.md](DECISIONS.md); a cut the report must justify against CP1 also goes in `.claude/13-deviations-from-cp1.md`.

Oct 12, 2026 · @Dylan

Sprint plan from semester week 3 (now) to week 14: learn and build in weeks 3 to 8, write the report in weeks 9 to 11, keep week 12 as a flex week for either the report or build overflow, then poster, demo and submission. The model is tested first: the RQ1 evaluation runs in Python in weeks 3 and 4, alongside the JavaScript and TypeScript crash course. Write a logbook entry every week.

## At a glance

| Week | Stage | App (TypeScript) | Model and server (Python) | Status |
| --- | --- | --- | --- | --- |
| 3 (rest of this week) | Start | JavaScript refresher | RQ1 dataset: generation matrix and prompt templates; start generating entries | In progress |
| 4 | Learn | TypeScript essentials, then React and Expo basics; theme, tabs, static login screen | Finish and review the 100 entries; run MentalBERT and the zero-shot baseline; compute the metrics | Not started |
| 5 | Build | F001 auth and onboarding; F002 check-in screens | Routing in Python with pytest; POST /check-in calling the classifier; draft the RQ1 results | Not started |
| 6 | Build | F003 and F004: processing, response and crisis screens | LLM response call, fallbacks, static crisis layout | Not started |
| 7 | Build | F005 memory screen; F006 Home, Calendar, Day detail, Stats | Memory engine; retry (REQ\_F312). Milestone: core loop works end to end | Not started |
| 8 | Build | F007 DASS-21 and F008 settings; APK; feature freeze | DASS-21 scoring and AI response; finish tests and the README test map | Not started |
| 9 | Report | Update Chapters 1 to 3 for D1 to D4 and design changes |  | Not started |
| 10 | Report | Chapter 4 Results and Discussion |  | Not started |
| 11 | Report | Chapter 5, Abstract, appendix, full proofread |  | Not started |
| 12 | Flex | Report polish, or finish build items that slipped |  | Not started |
| 13 | Present | Poster; rehearse the demo and V&V walkthrough |  | Not started |
| 14 | Submit | Final submission and presentation |  | Not started |

## Stack and why FastAPI stays Python

Meadow is three separate programs that talk over HTTP and JSON: TypeScript on the phone, Python on every server.

| Part | Language | What it does | Weeks |
| --- | --- | --- | --- |
| App (on the phone) | TypeScript, React Native, Expo | Screens, check-in input, calendar, stats, reminders | 3 to 8 |
| Backend | Python, FastAPI | Routing and safety core, LLM calls, memory engine, database gateway | 5 to 8 |
| Classifier service | Python, Hugging Face Transformers | Runs MentalBERT and returns class probabilities | 3 to 4 |

The app never runs Python. It sends a request such as "here is a check-in" to a FastAPI address and gets JSON back, which any language can do. Python stays on the server because MentalBERT needs it, the CP1 justification for FastAPI still holds, and Dylan already knows Python up to classes and objects.

## How to use Claude while learning

Claude acts as a tutor, not the author of the app.

1. **Write one, then speed up.** You write the first instance of every pattern yourself (the first screen, the first form, the first API call, the first test). Once you can explain it, Claude may help produce the repetitive ones that follow, and you review them.
2. **Always yours:** the distress score and routing logic (TypeScript and Python), the check-in submit flow, the memory engine rules, and the classifier evaluation. These carry the marks and the demo Q&A.
3. **Claude may do on request:** project setup, config, EAS and Supabase client setup, navigation skeleton, styling of repeated screens from the design, and test boilerplate.
4. **Hints before answers.** When stuck, ask for a hint first, then the full answer if you still need it.
5. **Explain it back.** After each feature, explain what each part does. This feeds your logbook and presentation Q&A.
6. **Read errors yourself first.** Paste the error with your guess at what it means.

## Weeks 3 to 4: Test the model first, learn alongside

The RQ1 evaluation needs no app, uses Python you already know, and its results feed Chapter 4, so it goes first. Dataset generation is slow manual review work, which pairs well with short bursts of JavaScript and TypeScript study.

**Model (Python), following Section 3.7**

- [ ] Week 3: generation matrix (stressor × persona × writing style) and one prompt template per class
- [ ] Week 3: start generating entries one at a time, reviewing each against its class and the keyword rule
- [ ] Week 4: finish 100 entries (25 per class, some over 128 tokens); send 5 per class to your second rater
- [ ] Week 4: script that loads `ourafla/mental-health-bert-finetuned` with [Transformers pipelines](https://huggingface.co/docs/transformers/main_classes/pipelines), applies 128-token chunking, and classifies every entry
- [ ] Week 4: run the same entries through the zero-shot gpt-4o-mini baseline
- [ ] Week 4: accuracy, macro F1, per-class precision and recall, confusion matrices, and Cohen's Kappa (scikit-learn); save the outputs for Chapter 4

**App (TypeScript)**

- [ ] Week 3: JavaScript refresher, [javascript.info](https://javascript.info/) Part 1 chapters 2, 4 and 5.2 to 5.5, plus "Promises, async/await"
- [ ] Week 4: [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html) "The Basics" and "Everyday Types"; write `distressScore`, `routeCheckIn` and `countWords` in TypeScript
- [ ] Week 4: [react.dev Quick Start](https://react.dev/learn), [Thinking in React](https://react.dev/learn/thinking-in-react), then the [Expo tutorial](https://docs.expo.dev/tutorial/create-your-first-app/) inside your Meadow repo
- [ ] Week 4: `theme.ts`, five bottom tabs ([Expo Router tabs](https://docs.expo.dev/router/advanced/tabs/)), and a static login screen you build yourself

## Weeks 5 to 8: Build

Four weeks for the whole app, in SRS order. Write tests in the same week as each feature (D2). The core loop must work end to end by the end of week 7; if it doesn't, start the cut list immediately.

**Week 5: F001 and F002, plus the check-in endpoint**

- [ ] Supabase sign-up, login and onboarding saved to `profiles` (REQ\_F101 to REQ\_F108), via [Supabase with Expo React Native](https://supabase.com/docs/guides/getting-started/tutorials/with-expo-react-native)
- [ ] Mood rating, journal with the 10-word gate, template sheet (REQ\_F201 to REQ\_F206)
- [ ] Python: routing ported with `pytest` tests for all eight Table 3.2 cases ([pytest](https://docs.pytest.org/en/stable/getting-started.html))
- [ ] Python: FastAPI `POST /check-in` with Pydantic validation, calling the classifier and routing ([FastAPI tutorial](https://fastapi.tiangolo.com/tutorial/))
- [ ] Report: draft the RQ1 results from week 4's outputs

**Week 6: F003 and F004**

- [ ] LLM response call shaped by the route, with the memory block in the prompt (REQ\_F306, REQ\_F307)
- [ ] Screens 9 to 16: processing, standard, heightened, unavailable, no key, heightened fallback, crisis, static crisis
- [ ] Fixed hotlines and the 999 line; every failure path saves the check-in and fabricates nothing (REQ\_F309 to REQ\_F311, REQ\_F401 to REQ\_F406)

**Week 7: F005 and F006**

- [ ] Memory update after each response, insert and archive only (REQ\_F308); memory screen (REQ\_F501 to REQ\_F505)
- [ ] Home, Calendar coloured by the user's own rating, Day detail, Stats; retry on entries with no response (REQ\_F312)
- [ ] Done when: a full check-in runs on your phone from login to response to saved memory to calendar

**Week 8: F007, F008 and freeze**

- [ ] DASS-21 questions, doubled scores and bands, AI response that describes and never routes
- [ ] More menu, profile and encrypted API key, crisis directory, log out and delete account, reminders with [Expo Notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)
- [ ] APK through [EAS Build](https://docs.expo.dev/build-reference/apk/); app tests with [Jest](https://docs.expo.dev/develop/unit-testing/); README test map
- [ ] Feature freeze at the end of the week

## Weeks 9 to 14: Report, poster and demo

The app is frozen from week 9. Week 12 is the flex week: a fourth report week if the build finished on time, or the place to finish slipped build items.

- [ ] **Week 9:** update Chapters 1 to 3 for D1 to D4 and the design changes (Table 3.19, Figures 3.5 and 3.10, Sections 3.3.2, 3.5.1 and 3.5.2)
- [ ] **Week 10:** Chapter 4 Results and Discussion: RQ1 metrics against the zero-shot baseline with Suicidal recall first, and RQ2 as the working system tied back to its requirements
- [ ] **Week 11:** Chapter 5 Conclusion and Future Work (each item tied to a stated limitation), Abstract, appendix with the GitHub link, full proofread
- [ ] **Week 12 (flex):** report polish, or slipped build items
- [ ] **Week 13:** poster, demo script, and a rehearsed V&V walkthrough using the README test map
- [ ] **Week 14:** final submission and presentation

## Cut list

If the build runs late, cut from the top of this list down, and log each cut in the Decisions Log so the report can explain it.

1. Editing and adding motivational quotes (keep a fixed list)
2. Reminder frequency pills and day circles (keep one daily reminder time)
3. Stats time windows (keep two weeks only)
4. DASS-21 history list (show the latest result only)
5. Restoring historical memories (keep view, edit and delete)
6. Writing template sheet (REQ\_F205 is a Should)
7. Google sign-in (REQ\_F102 is a Should; keep email and password)

**Never cut:** every Must requirement in F001 to F005, the safety rules, the static crisis fallback, the RQ1 evaluation, the APK and the test suites.
