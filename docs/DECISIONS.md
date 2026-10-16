# Meadow: decisions register

Every decision made in this repository up to **15 October 2026**, gathered in one place before the move from Flutter to React Native (CP-1). Compiled from CLAUDE.md, the `.claude/` specification library, the design bundle notes, the asset notes, the code and tests, and the commit history.

Each row gives the decision, its status, and where it was found. The reasoning stays in the source; this file is the index to it.

A decision is kept whether or not it was made while building in Flutter. Only those that are purely about Flutter or Dart tooling are set aside, and they are listed in section 15 so that nothing disappears silently. Where a Flutter decision carries a principle that survives the move, the principle is kept in its own section and the Flutter mechanism is listed in section 15.

## Status

The three values from [.claude/README.md](../.claude/README.md).

| Status | Meaning |
| --- | --- |
| **Locked** | In the submitted CP1 chapter, approved by the supervisor, or set by Dylan as a standing rule or ruling. Change it only after flagging the conflict |
| **Derived** | Decided during CP2 to make the chapter buildable. Revisable, but must stay consistent with the Locked material around it |
| **Open** | Deliberately left tunable, such as thresholds, prompt wording, and the LLM provider |

## Source key

| Key | Where |
| --- | --- |
| CLAUDE | [CLAUDE.md](../CLAUDE.md) |
| 01 | [.claude/01-project-and-methodology.md](../.claude/01-project-and-methodology.md) |
| 02 | [.claude/02-feature-design.md](../.claude/02-feature-design.md) |
| 03 | [.claude/03-routing-safety-core.md](../.claude/03-routing-safety-core.md) |
| 04 | [.claude/04-llm-response-and-memory.md](../.claude/04-llm-response-and-memory.md) |
| 05 | [.claude/05-requirements.md](../.claude/05-requirements.md) |
| 06 | [.claude/06-use-cases-and-flows.md](../.claude/06-use-cases-and-flows.md) |
| 07 | [.claude/07-architecture.md](../.claude/07-architecture.md) |
| 08 | [.claude/08-database-schema.md](../.claude/08-database-schema.md) |
| 09 | [.claude/09-api-contracts.md](../.claude/09-api-contracts.md) |
| 10 | [.claude/10-interface-design.md](../.claude/10-interface-design.md) |
| d1 to d26 | Decision N in the "Decisions taken" log of 10 |
| 11 | [.claude/11-evaluation-protocol.md](../.claude/11-evaluation-protocol.md) |
| 12 | [.claude/12-constraints-and-limitations.md](../.claude/12-constraints-and-limitations.md) |
| 13 | [.claude/13-deviations-from-cp1.md](../.claude/13-deviations-from-cp1.md) |
| assets | [assets/README.md](../assets/README.md) and [assets/fonts/README.md](../assets/fonts/README.md) |
| code, test | Flutter files under `lib/` and `test/`, kept at the git tag `flutter-archive` (commit `a5b4e54`). Read one with `git show flutter-archive:lib/theme/meadow_colors.dart` |
| roadmap | [docs/LEARNING-ROADMAP.md](LEARNING-ROADMAP.md), from Claude Chat, 12 October 2026 |
| cp1 | [docs/cp1/](cp1/00-index.md), the submitted proposal verbatim, every chapter |
| rubric | [docs/CP2-RUBRIC.md](CP2-RUBRIC.md), with the official PDF beside it |
| handoff | Dylan's planning-chat handoff, pasted into the Claude Code session of 15 October 2026 |

---

## 1. CP2 changes

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| CP-1 | The app moves from Flutter (Dart) to **React Native with Expo, in TypeScript**, using Expo Router. Backend stays FastAPI, the classifier stays a separate Python service, data and auth stay Supabase. Reason: job demand for React and TypeScript, and wanting to learn them properly. Supervisor-approved 13 October 2026 | Locked | handoff §1 D1 |
| CP-2 | Software testing is **not written up in the report**. It lives in code: pytest for the backend and classifier, Jest and React Native Testing Library for the app. Markers reach the suites through the GitHub link in the report appendix | Locked | handoff §1 D2 |
| CP-3 | The SRS stays as submitted in CP1. F001 to F005 are fully specified; F006 to F008 are built but carry no requirement ids | Locked | handoff §1 D3, 05 |
| CP-4 | The CP1 Gantt chart is not carried into CP2. There is no schedule to follow or update | Locked | handoff §1 D4 |
| CP-5 | Target layout: `app/` (Expo), `backend/` (FastAPI with supabase-py), `classifier/` (Python service), `docs/` | Locked | handoff §2 |
| CP-6 | The Android APK is the delivery target, built with EAS Build | Locked | handoff §2 |
| CP-7 | **Tutor mode.** Dylan writes app features and backend logic. Claude may do scaffolding, config, tooling and boilerplate when asked, explains concepts with a Meadow example first, reviews and asks guiding questions rather than rewriting, gives hints before answers, and writes feature code only when explicitly asked, then explains it line by line | Locked | handoff §8 |
| CP-8 | Nothing is committed or pushed without Dylan's approval | Locked | handoff §8 |
| CP-9 | **The repo palette (d24) wins over the 18 September token sheet.** The token sheet's colours failed WCAG AA contrast; its type, shape, space and motion values still stand | Locked | Dylan, 15 October 2026 |
| CP-10 | **The app uses supabase-js for sign-in only.** Every read and write of data goes through the backend, as API-3 requires. Ruling on R-1 | Locked | Dylan, 15 October 2026 |
| CP-11 | The six empty states and the undrawn screens are built from their specification in 10 (UI-26, UI-27). Offline, loading and form-error states stay unspecified. Ruling on R-2 | Locked | Dylan, 15 October 2026 |
| CP-12 | **The specification stays in the repo**: 10 for the interface and its decision log, 13 for departures from CP1. There is no separate spec in `docs/design/`. Ruling on R-3 | Locked | Dylan, 15 October 2026 |
| CP-13 | The Claude Design project has not changed since the 18 September 2026 import, so the bundle in `.claude/design/` is current | Locked | Dylan, 15 October 2026 |
| CP-14 | Keep the existing GitHub repository, `dylanyeojy/meadow`, rather than starting a new one | Locked | Dylan, 15 October 2026 |
| CP-15 | **NF001 (performance) and NF003 (usability) are not validated in CP2.** They stay in the SRS as targets, and the report states plainly that they were not measured, as a limitation. Needs an entry in 13. Ruling on R-4 | Locked | Dylan, 15 October 2026 |
| CP-16 | **The distress score and routing are written in Python only**, in the backend. The app's only check-in logic is the word count, a courtesy check the backend repeats | Locked | Dylan, 15 October 2026 |
| CP-17 | **Restoring historical memories stays in scope** and comes off the roadmap's cut list. The automatic archiving (MEM-9, MEM-10) relies on it as the way back | Locked | Dylan, 15 October 2026 |
| CP-18 | Python uses `venv`, `pip` and a `requirements.txt` per service. The classifier runs PyTorch's CUDA build on the development machine's NVIDIA GPU (GTX 1660 Ti, 6 GB) | Locked | Dylan, 15 October 2026 |
| CP-19 | Dylan creates the Expo app in week 4 with `create-expo-app`, as the first step of the Expo tutorial. Claude configures around it on request | Locked | Dylan, 15 October 2026 |
| CP-20 | The learning roadmap sets the order of work, from week 3 (12 October 2026): RQ1 evaluation in weeks 3 and 4, build in weeks 5 to 8 with the mid-semester break (16 to 22 November) for catch-up, report in weeks 9 to 11, submission by 24 December in week 12, then the poster and demo. Where it disagrees with this register, this register wins | Locked | roadmap, updated 15 October 2026 |
| CP-21 | **Verification and validation (20% of the CP2 rubric) is assessed in the project demonstration and presentation, not in the written report.** CP-15 therefore stands. The roadmap's week 13 walkthrough uses the README test map | Locked | Dylan, 15 October 2026 |
| CP-22 | **The final report is due on 24 December 2026.** The poster, demo and presentation come after it, on a date not yet announced | Locked | Dylan, 15 October 2026 |
| CP-29 | **The RQ1 evaluation is split.** Claude writes the scripts on request and explains them line by line: entry generation, chunking and classification, the zero-shot baseline, and the metrics. Dylan approves the generation matrix and prompt templates, reviews every entry by hand (CP1's main quality control), arranges the second rater, and interprets the results. Reason: interview preparation in weeks 3 and 4, and learning time is better spent on the app code Dylan writes from week 5. The report's AI-use acknowledgement must say so (C11 in 13). Generation uses Claude Sonnet 5.5 (`claude-sonnet-5-5`, chosen 16 October 2026), not a GPT model, so the GPT baseline is not tested on text from its own family | Locked | Dylan, 15 October 2026 |
| CP-30 | **The RQ1 generation matrix** (`classifier/evaluation/generation/matrix.json`): 5 stressors, 3 personas that are personalities with a year and background, and 3 writing styles that also set length (30 to 70, 80 to 150 and 200 to 350 words), so 45 combinations. Each class draws 25 different ones, **balanced-random**: every stressor exactly 5 times, from seed 20261016, saved once in `dataset/plan.json`. The script picks each entry's event at random and records it; events are tagged positive, neutral or negative, and the Suicidal class never draws a positive one, so a Normal entry can be about bad news and a Depression entry about good news. Personas include an international student, so the report should describe the dataset as students *at* Malaysian universities | Locked | Dylan, 15 and 16 October 2026 |
| CP-31 | **Entries are generated through the Batch API and reviewed in rounds**, in an Excel sheet with a pass or reject dropdown and a note column, instead of one at a time at the keyboard. Each batch request is independent and produces one entry, so CP1's "never in bulk" rule still holds. Rejects are regenerated with the same combination and event; one rejected 3 times is flagged for a possible change of event. Every generation is kept in `dataset/state.json`. The 8-entry pilot runs the same way first. Refusal fallback to another model is off, so every entry comes from one named model. Reason: half the cost, and review fits around interview preparation. A deviation, C12 in 13 | Locked | Dylan, 16 October 2026 |
| CP-27 | **Everything in the repo is meant to be public**, including `.claude/`, `CLAUDE.md`, `Methodology Chapter.docx` and all of `docs/`, so the decision records, specs and learning process are visible. This repo itself goes public when Dylan chooses; no filtered copy is needed. The one exception is the writing-style guides in `.claude/writing-style/`, which stay local and out of git (CP-25). Replaces an earlier plan, the same day, to keep this material private | Locked | Dylan, 15 October 2026 |
| CP-28 | ~~Public files never mention private material.~~ Withdrawn with the private/public split it served (CP-27). The READMEs written under it, which cite proposal sections and requirement ids, stand on their own and are kept | Locked | Dylan, 15 October 2026 |
| CP-23 | **`docs/cp1/` is the verbatim record of what CP1 said**, every chapter including §3.6 and the reference list. Its Chapter 3 text matches `Methodology Chapter.docx` word for word (94 of 94 prose paragraphs; §3.6 is not in the docx, so it could not be checked). It ranks below this register and the interface specification, and above the `.claude/` transcriptions | Locked | Dylan, 15 October 2026 |
| CP-24 | The Claude Chat decisions log and roadmap snapshots of 15 October 2026 are retired. Their D1 to D4 reasons are kept in A5 to A7, C9 and E of 13, and the roadmap copy is [LEARNING-ROADMAP.md](LEARNING-ROADMAP.md) | Locked | Dylan, 15 October 2026 |
| CP-25 | The report writing-style guides are kept in `.claude/writing-style/`, on this machine only and not in git | Derived | 15 October 2026 |

## 2. Product and scope

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| PR-1 | Meadow is AI-powered emotional state detection and personalised wellness support for Malaysian university students | Locked | CLAUDE, 01 |
| PR-2 | A check-in is a **four-dimension mood rating plus a mandatory journal entry**, captured together | Locked | CLAUDE, 02, `REQ_F202`, `REQ_F203` |
| PR-3 | Dimensions, each 1 to 5: mood, sleep quality, anxiety, social connectedness. **Anxiety is the only reversed one: 5 is most anxious** | Locked | 02 |
| PR-4 | Self-esteem is excluded from the daily rating, being a stable trait; it is engaged through self-compassion framing instead | Locked | 02 |
| PR-5 | Journal minimum is **10 words**. The number is a working threshold | Open | `REQ_F204`, 02 |
| PR-6 | Optional writing templates, **free-form the default**: Blank free-form, Gratitude, Self-reflection, Brain dump | Locked | `REQ_F205`, 10 screen 8 |
| PR-7 | Reminders are the adherence mechanism, at times the user sets. Timetable inference was rejected | Locked | 02 |
| PR-8 | **No streaks, no elapsed-time counters, no gamification**, on ethical grounds | Locked | 02, 12 |
| PR-9 | Quote of the day: one rotating quote on Home, from built-ins plus the user's own, **computed from date modulo quote count**, never stored as a status or fetched | Locked | CLAUDE, 09 |
| PR-10 | Custom quotes are managed inside Reminders settings (screen 23), edited inline | Derived | 10 screen 23 |
| PR-11 | Onboarding is **exactly three steps**: welcome with non-skippable disclaimer, profile details, reminders (skippable) | Locked | 02, `REQ_F105` to `REQ_F107` |
| PR-12 | The disclaimer states the app is not diagnostic and that **journal text is sent to an external AI provider** | Locked | `REQ_F105`, 10 screen 3 |
| PR-13 | The API key field lives under More and never gates account creation. The baseline DASS-21 is a nudge, not a gate | Locked | 02 |
| PR-14 | Account deletion removes every record and is carried out by the backend, since revoking the auth account needs privileges the client lacks | Locked | 02 |
| PR-15 | The classifier is **English-only**. Code-switching and Manglish are a documented limitation, not a bug to fix | Locked | CLAUDE, 12 |
| PR-16 | Meadow is not a diagnostic tool. Thresholds, safety wording and response framing have had no clinical review, a recorded limitation | Locked | 12 |
| PR-17 | Usability target (NF003): onboarding in at most 3 steps and under 3 minutes, a check-in in under 2 minutes, for a first-time user. Not validated in CP2 (CP-15) | Locked, values Open | 05 |
| PR-18 | Performance target (NF001): the response shows within 10 seconds for 95% of check-ins. Not validated in CP2 (CP-15) | Locked, value Open | 05 |
| PR-19 | Availability (NF004): no check-in lost, no reply fabricated, crisis resources in 100% of crisis-flagged cases | Locked | 05 |

## 3. Routing safety core

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| SA-1 | Routing is **deterministic Python in the FastAPI backend. The LLM never decides the path** | Locked | CLAUDE, 03, `REQ_F304` |
| SA-2 | The routing core is **pure**: input in, decision out, no side effects, no network or database calls | Locked | CLAUDE, 03 |
| SA-3 | Distress score: reverse-code mood, sleep and social as `6 - value`, leave anxiety as entered, take the **mean of the four** | Locked | 03, `REQ_F303` |
| SA-4 | Bands: low below 3.0, moderate 3.0 up to but not including 4.0, severe 4.0 or above | Locked | 03 |
| SA-5 | Single-extreme flag: any aligned value at 5, meaning raw mood 1, sleep 1, social 1, or anxiety 5 | Locked | 03 |
| SA-6 | Rules in fixed order, first match wins. **Crisis** if top label is Suicidal or P(Suicidal) is at least 0.35. **Heightened-caution** if distress is severe, any single dimension is at its worst, or P(Suicidal) is at least 0.15 and below 0.35. Otherwise **Standard** | Locked | 03 |
| SA-7 | Escalation is one-directional: **the mood rating can only escalate, never lower, the path**, and Crisis triggers on the classifier alone | Locked | 03, `REQ_F305` |
| SA-8 | 0.35, 0.15 and 4.0 are working defaults, **held fixed for the RQ1 evaluation**. Any later calibration uses its own labelled data, never the evaluation set | Open values, Locked rule | 03, 11 |
| SA-9 | The crisis threshold is low on purpose, favouring recall over precision | Locked | 03 |
| SA-10 | The agreement flag (corroborated or divergent) shapes the wording, never the route | Locked | 03 |
| SA-11 | The router returns six fields (path, agreement, distress score, top label, confidence, P(Suicidal)) plus `case`, naming which of the eight Table 3.2 rows fired | Locked six, Derived `case` | 03 |
| SA-12 | Eight cases, each with a required tone (Table 3.2) | Locked | 03 |
| SA-13 | Minimum tests: all eight cases; boundaries at P(Suicidal) 0.15, 0.349 and 0.35 and distress 3.0 and 4.0; a Suicidal label with the best mood values still routes Crisis; anxiety direction; single-extreme override; purity | Derived | 03 |
| SA-14 | **There is no default route.** A classifier failure saves the entry and shows "classification unavailable", never Standard | Locked | 09, 12 |

## 4. Classifier service

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| CL-1 | Model: `ourafla/mental-health-bert-finetuned`. Its four classes (Normal, Anxiety, Depression, Suicidal) are inherited from the checkpoint | Locked | 02 |
| CL-2 | A **separate service called over HTTP**, never imported by the backend. Moving from local to a host such as Modal changes only the URL | Locked | 02, 07, .claude/README |
| CL-3 | It receives **journal text only**: no mood values, no user id, no identity fields | Derived | 09 |
| CL-4 | `POST /classify` returns the full aggregated distribution, `top_label`, `chunked`, `chunk_count`, and `chunk_probabilities` | Derived | 09 |
| CL-5 | Entries over 128 tokens are chunked: **maximum P(Suicidal), mean of the other three**. The result is never renormalised | Locked rule, Derived contract | `REQ_F302`, 09 |
| CL-6 | Chunking is owned by the classifier service, not the backend | Locked | 02, figure 3.5 |
| CL-7 | `GET /health` reports readiness | Derived | 09 |
| CL-8 | Any non-200, timeout or malformed body is a classification failure. No inline retry, no guessed label | Derived | 09 |
| CL-9 | Keep a local copy of the model weights, early. Done 15 October 2026, in `classifier/models/` (not in git) | Locked | 12 |
| CL-10 | **Output order is 0 Anxiety, 1 Depression, 2 Normal, 3 Suicidal.** The model's config leaves the labels unnamed; the mapping comes from the model card's example code. Verify it on obvious sentences before the evaluation | Derived | model card, 15 October 2026 |
| CL-11 | The tokenizer accepts 512 tokens but the model was fine-tuned at 128, so the service applies the 128-token limit and the chunking itself | Derived | model card, 15 October 2026 |

## 5. LLM response layer and safety escalation

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| LLM-1 | Lives entirely in the backend and calls an external LLM over its API | Locked | 04 |
| LLM-2 | **One shared component for all three paths.** Crisis is a specialisation; only the system prompt's instruction set differs | Locked | CLAUDE, 04 |
| LLM-3 | Every call receives the label and confidence, agreement flag and distress score, the four mood values, the journal text, and the memory block | Locked | 04 |
| LLM-4 | Replies are generated, not templated | Locked | 04 |
| LLM-5 | Standard and heightened replies use self-compassion framing, presented as a design response, not an established treatment | Locked | 04 |
| LLM-6 | Prompt wording is tuned during implementation | Open | 04 |
| LLM-7 | Two LLM calls per check-in: the response, then a separate memory update | Locked | 07 |
| LLM-8 | Working model `gpt-4o-mini` | Open | 07, handoff §2 |
| LLM-9 | **Bring your own key.** Encrypted before storage, protected by RLS. Without a key, check-ins still save, no response is generated, a dismissible Home prompt points to the key field, and the crisis fallback still applies | Locked | 02, `REQ_F405` |
| LLM-10 | Failure per path: Standard shows an error and invents nothing; Heightened shows a fixed supportive message linking to the directory; Crisis shows the static crisis layout; a classifier failure shows an error. The check-in is saved in every case | Locked | 04, `REQ_F309` to `REQ_F311` |
| LLM-11 | **A failed generation never fabricates a reply** | Locked | 04 |
| LLM-12 | Generated text is not validated in code before display, a documented limitation, reduced on the crisis path by fixed content | Locked | 12 |
| ESC-1 | The crisis response is short, hedged, non-diagnostic, encourages reaching out, and does not continue the conversation | Locked | `REQ_F401`, `REQ_F402`, `REQ_F406` |
| ESC-2 | **Exactly two inline hotlines, both 24 hours**: MIASA Crisis Helpline 1800-180-066 and Befrienders KL 03-7627 2929 | Locked | `REQ_F403`, 04 |
| ESC-3 | Hotlines are **fixed content, never generated** | Locked | `REQ_F404` |
| ESC-4 | The **static crisis layout** shows when generation fails or no key is stored. Both failure edges land on the same screen | Locked | `REQ_F405`, figure 3.8 |
| ESC-5 | The crisis check comes before the key check, so a keyless crisis never sees the non-crisis keyless screen | Locked | figure 3.5, 09 |
| ESC-6 | "If you're in immediate danger, call 999." on both crisis screens as plain text, **not a tap target**, held as static client copy rather than an API field | Derived | d6, 09, CLAUDE |
| ESC-7 | **Talian Kasih 15999** is listed in the crisis directory only, never inline | Derived | d5, 13 C2 |
| ESC-8 | Crisis resources are **reachable at all times**, independent of the classifier, the LLM and the key | Locked | `REQ_F003`, 02 |
| ESC-9 | Hotline captions: "24 hours · free and confidential" and "24 hours · emotional support" | Derived | 09, 10 screen 15 |

## 6. Memory Engine

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| MEM-1 | **One atomic fact per row**: fact text, category (durable or temporary), status (active or historical), timestamps, owner | Locked | CLAUDE, 04 |
| MEM-2 | Identity fields live in `profiles` and are the user's; facts live in `memories` and are written by the LLM. The schema enforces the boundary, not a prompt | Locked | 04 |
| MEM-3 | Dates are written into the fact text itself | Locked | 04 |
| MEM-4 | **Append and archive.** The update call returns new facts and the ids of facts no longer true. The backend inserts and changes status, nothing else. **Stored text is never rewritten by the LLM** | Locked | CLAUDE, 04 |
| MEM-5 | The user may edit fact text directly. The never-rewrite rule binds the LLM, not the user | Locked | `REQ_F502`, 05 |
| MEM-6 | Read path, synchronous: identity fields plus all active facts in one block. An empty block is a normal first use | Locked | `REQ_F306`, 04 |
| MEM-7 | Write path, after the response is shown. A failed update is skipped | Locked | `REQ_F308`, 04 |
| MEM-8 | Ids returned by the LLM that were not in the fetched set are ignored | Locked | 04 |
| MEM-9 | Ceiling of **50 active facts**; above it, the least recently updated are archived | Derived, 3 Oct 2026 | 04 |
| MEM-10 | Temporary facts with a date are archived once it passes; undated ones after **60 days** without update. Durable facts never expire on age | Derived, 3 Oct 2026 | 04 |
| MEM-11 | **No vector database, no RAG** | Locked | CLAUDE, 04 |
| MEM-12 | Archived facts stay visible and restorable | Locked | `REQ_F505` |
| MEM-13 | No endpoint triggers the memory write; it runs only inside the check-in pipeline | Derived | 09 |

## 7. DASS-21

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| DASS-1 | Periodic, under More, nudged once a semester. **Structurally separate from the MentalBERT pipeline**: never classified, never routed | Locked | 02, CLAUDE |
| DASS-2 | 21 items, four options in the **published order, lowest first**, with the frequency word as a caption | Derived | d21 |
| DASS-3 | Scored on the server. Raw subscale sums (0 to 21) are stored; doubling to 0 to 42 and banding happen on read | Derived | 08, 09 |
| DASS-4 | Published Lovibond severity bands are shown. They score the user's own answers and are **not classifier output**. They are never written to memory | Derived | d14, CLAUDE |
| DASS-5 | Results carry an **AI response** (new scope beyond CP1). It describes and compares with the previous result, the comparison computed in code; no comparison on a first check; it reads memory but **never writes to it**; never diagnoses, advises treatment or routes | Derived | d13, 13 A2 |
| DASS-6 | A nullable `ai_response` column, a retry endpoint, and specified keyless and failed states | Derived | d13, 08 |
| DASS-7 | A fixed ochre support chip appears when any subscale is Severe or above, set by a server flag `show_support` | Derived | d17 |
| DASS-8 | An introduction screen (22a) before question 1 gives point-of-use disclosure: answers, scores and memory notes go to the AI service | Derived | d14, 13 A3 |
| DASS-9 | Never uses the crisis field treatment. The instrument has no suicide item | Derived | 10 screen 27 |
| DASS-10 | Stats shows DASS-21 history as a tappable list; score chips are coloured **by band, not by subscale** | Derived | d22 |

## 8. Data and database

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| DATA-1 | Five tables: `profiles`, `check_ins`, `memories`, `dass21_results`, `quotes`. Every child keys to `profiles` by `user_id`; no child-to-child links | Locked | 08 |
| DATA-2 | The `profiles` primary key is the Supabase Auth uid. `reminder_config` and `encrypted_api_key` are columns on it, not tables | Locked | 08 |
| DATA-3 | `reminder_config` is `{ enabled, times[], days[7] }`, Monday first. The Daily / Weekdays / Weekends / Custom preset is **derived from the days, never stored** | Derived | 08, 10 screen 5 |
| DATA-4 | Outcome is encoded in nullability. **An entry is retryable when `llm_response` is null** | Derived | 08 |
| DATA-5 | Mood values are stored raw. Reverse coding is never persisted | Derived | 08 |
| DATA-6 | DDL refinements: `text`, `timestamptz`, `smallint`, `real`, CHECK constraints, two indexes, `updated_at` on `memories`, `DASS-21_results` renamed `dass21_results` | Derived | 08, 13 B2 |
| DATA-7 | `agreement_flag` is not stored; it is recoverable from label and distress score | Derived | 08 |
| DATA-8 | RLS on all five tables, owner-only. Quotes are readable when built-in (null owner) or owned | Derived | 08 |
| DATA-9 | The backend queries **on behalf of the signed-in user**, forwarding their JWT. The service role is used for account deletion only | Derived | 08 |
| DATA-10 | **The stored API key is never returned to the client**, encrypted or otherwise. No hint, prefix or suffix is stored. The profile shows a fixed mask of twenty bullets, and the eye toggle reveals only a key being typed | Locked | CLAUDE, 08, 09, d11, d15 |
| DATA-11 | `on delete cascade` from `auth.users` through `profiles` to every child | Derived | 08 |
| DATA-12 | Every check-in is saved whatever the outcome | Locked | `REQ_F309` |
| DATA-13 | An unfinished check-in is not saved on the device. A check-in exists only once the backend has it | Derived | code `check_in_controller.dart` |

## 9. Architecture and API

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| API-1 | Client-server, layered, with a service-oriented boundary to the classifier and the LLM | Locked | 07 |
| API-2 | **Thin client**: no routing rules, prompt construction or memory logic in the app | Locked | 07 |
| API-3 | **The backend is the only part that reaches the database.** Sign-in is the one exception, done directly against Supabase Auth | Locked | 07 §3.5.1, 09 |
| API-4 | Backend and classifier run on the development machine during CP2; Supabase is in the cloud | Locked | 07 |
| API-5 | One `display.kind` discriminator tells the app which screen to draw: `response`, `response_gentle`, `crisis`, `classification_unavailable`, `generation_failed`, `supportive_fallback`, `no_api_key`. The app infers nothing. `response_gentle` is a rendering instruction, not a classification | Derived | 09, d3 |
| API-6 | `classification_label`, `class_probabilities`, `distress_score` and `route` never appear in any response body | Derived | 09 |
| API-7 | `POST /check-ins` returns 422 under ten words (nothing saved), otherwise 200, degraded if needed. Retry returns 409 if a response exists, re-runs the full pipeline, and can return any path including crisis | Derived | 09 |
| API-8 | History returns raw values and `has_response`. Calendar colour is computed in the app from the `mood` value alone | Derived | 09 |
| API-9 | Every endpoint requires the Supabase JWT as a bearer token | Derived | 09 |
| API-10 | The API base URL lives in **one config or env file**: the LAN IP or a tunnel for a real phone, plus a debug cleartext allowance | Locked | CLAUDE, 07 |
| API-11 | The app talks to an interface, so the fake API and the real client swap in one place. **The fake never imitates routing**: its scenario is picked by hand | Derived | code `check_in_api.dart`, `fake_check_in_api.dart` |

## 10. Interface: navigation, screens and copy

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| UI-1 | **Five-item bottom navigation: Home, Calendar, Check in, Stats, More.** Check in is a centre action, not a tab, and never takes an active state. DASS-21 lives under More | Locked | CLAUDE, 10 |
| UI-2 | Each tab keeps its own stack. Tapping the active tab returns it to its first screen | Derived | code `app_shell.dart` |
| UI-3 | The check-in flow opens over everything, covering the navigation bar | Derived | code `router.dart` |
| UI-4 | Back in the check-in: from the journal it returns to the ratings, keeping both; while sending it does nothing (no cancel); from the ratings or a response it closes the flow | Derived | code `check_in_flow.dart` |
| UI-5 | The dimension hints ("Calm → tense" for anxiety) are load-bearing, since they tell the user anxiety runs the other way. "Next" waits until all four are rated | Derived | 10 screen 6, code |
| UI-6 | The counter carries the minimum: "4 / 10 words" in `muted`, then "32 words" in `sage`. **Done is disabled under ten.** The server enforces the same rule | Derived | d9 |
| UI-7 | **A template prompt is a hint, never inserted text.** The pill shows the chosen template's name. Free-form shows "Start writing…" | Derived | d26 |
| UI-8 | Holding screen: three breathing circles and three dots. **No progress bar, percentage or cancel** | Locked | 10 screen 9 |
| UI-9 | Response screens 10 to 16 are **one component with variants**, chosen by `display.kind` | Derived | 10 implementation notes |
| UI-10 | Visual order across paths reads light, warm, dark: standard sage, heightened ochre with an ochre primary button, crisis on the dark field. **Crisis is never ochre and never red** | Derived | d1, d2 |
| UI-11 | **Crisis screens 15 and 16**: full-bleed `crisisField` `#3A5A45`, white hotline cards as the visual hero, sage numbers and call buttons, a ghost "Back to home", no close glyph, light status bar icons. No red, no warning iconography, no alert styling | Locked | CLAUDE, d1, 10 |
| UI-12 | **Calendar colour comes from the self-reported mood rating, never the classifier** | Locked | CLAUDE, 02 |
| UI-13 | **No classifier label, score or risk value is ever shown or implied** | Locked | CLAUDE, 02 |
| UI-14 | **Past entries are read-only.** Delete is a top-right icon with a confirmation modal. Retry fills only a missing response | Locked | CLAUDE, d22 |
| UI-15 | Day detail with no response (19b) offers "Generate AI response", with cause-neutral copy and specified in-flight and failed states | Derived | d7, d20, 10 screen 19b |
| UI-16 | Mood values are shown raw. No reverse-coded value or distress score is displayed. Averages are hidden rather than shown as 0.0 | Locked | 02, 10 |
| UI-17 | Stats range chips: 2 weeks, Month, 3 months | Derived | 10 screen 20 |
| UI-18 | Memory screen: Active and Historical tabs. Active facts can be edited or removed (removal asks first); historical ones restored or removed. Identity fields do not appear there | Derived | 10 screen 26, d19, `REQ_F504` |
| UI-19 | The memory info sheet states that notes go to the AI service with each entry | Derived | d16 |
| UI-20 | More menu: profile card plus four rows; Crisis resources is the only row with an ochre tile; whole-row tap targets | Derived | 10 screen 21 |
| UI-21 | Google sign-in stays, through Supabase Auth's Google provider | Locked | `REQ_F102`, d4 |
| UI-22 | Password and key fields use an eye icon, not a "Show" label | Derived | 10 screens 1, 2, 25 |
| UI-23 | Home, top to bottom: quote of the day, the check-in card, "Your last two weeks" chart | Derived | 10 screen 17 |
| UI-24 | Day detail pages between the journal and the response in a two-page pager | Derived | 10 screen 19 |
| UI-25 | Reminders: Daily, Weekdays, Weekends, Custom presets over seven day toggles. The toggles are the real state | Derived | 10 screen 5 |
| UI-26 | Six empty states are specified with copy, built without a further design pass | Derived | d8, d23, 10 "Empty states" |
| UI-27 | Screens the design does not draw (22a, screen 27 keyless and failed, retry states, empty states, the entry delete confirmation) are specified in 10 and built directly | Derived | d23 |
| UI-28 | Copy: **sentence case, British English, no em dashes**. Model output is called **"AI responses", never "reflections"**. The template name "Self-reflection" stays. The copy of record is the table under d12 | Locked, Derived table | CLAUDE, d12, d18 |
| UI-29 | Android is the target: the iOS frame is mockup scaffolding. 402 by 874 is the reference viewport; Android conventions for the status bar, back and safe areas | Derived | 10 |

## 11. Design system

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| DS-1 | **One palette of 25 colours** in five OKLCH families (neutral, sage, ochre, clay, blue), generated by `.claude/tools/palette.py`, named through 23 roles. Widgets use roles, not steps | Derived, 4 Oct 2026 | d24 |
| DS-2 | The step rule: 0 to 200 surfaces; 300 to 500 the calendar mood scale only; **600 can be seen** (3:1, icons and lines); **700 to 900 can be read** (4.5:1, text and button fills) | Derived | d24 |
| DS-3 | **Every text pairing meets WCAG 2.2 AA at 4.5:1, every meaningful graphic 3:1**, checked by an automated test | Derived | d24, test `contrast_test.dart` |
| DS-4 | Five design values kept exactly: surface `#FDFCF9`, sand `#F4F1EA`, ink `#33322E`, crisisField `#3A5A45`, forest `#2E4636` | Derived | d24 |
| DS-5 | **Colours are defined in one palette file only.** A test fails on any colour literal anywhere else | Locked | CLAUDE, test `no_colour_literals_test.dart` |
| DS-6 | Transparency of a palette colour is allowed, new values are not. The Google logo is the one exception | Derived | 10 |
| DS-7 | **No semantic red.** Destructive actions use clay, and so does form validation | Derived | CLAUDE, code `meadow_theme.dart` |
| DS-8 | One page colour: `sandWarm` and the pale sage DASS-21 page are retired | Derived | d24 |
| DS-9 | Calendar: five sage steps for ratings 1 to 5, `ink` day numbers on every fill, a past day with no entry as an outline, no neighbouring-month days, today as a 2px `forest` ring, legend "no entry, that's okay" | Derived | d24, 10 |
| DS-10 | One colour per dimension at step 600: Mood sage, Sleep blue, Anxiety ochre, Social clay | Derived | d24 |
| DS-11 | One theme, no dark mode. The crisis field belongs to two screens, not a theme | Derived | code `meadow_theme.dart` |
| DS-12 | **Plus Jakarta Sans** for interface text, **Lora** for the journal, AI responses, the crisis message and quotes | Locked | 10 |
| DS-13 | Eleven named sans styles plus `reading` (sizes in 10). Body is 17. Nothing under 12 except nav labels at 11 | Derived | 10 |
| DS-14 | Inputs at 16; quotes in Lora italic at 17, and 15 in Reminders | Derived | 10, code `meadow_text.dart` |
| DS-15 | Every element uses its named style even where a mockup is a pixel off | Derived, 4 Oct 2026 | d25 |
| DS-16 | Layouts are checked at 150% system text size, guarded by a test | Derived | d25 |
| DS-17 | Fonts are **bundled, never fetched**. Only the weights used ship. Lora is Google's variable file unmodified, used at 400 only. The OFL licences ship with the app | Derived | assets, 10 |
| DS-18 | Radii: 20 cards, sheets, modals; 16 buttons, inputs, chips, tiles; 12 small squares, nested tabs, calendar cells; 8 checkboxes; 999 pills | Derived | 10 |
| DS-19 | Space: 22 side padding; 12 top and 16 bottom inside the system safe area; 18 to 20 card padding; 16 button vertical padding; 10 to 12 between cards; **44 minimum tap target, no exceptions**; 66 list rows tappable across the whole row | Derived | 10 |
| DS-20 | Components as specified in 10: primary, ghost and secondary buttons, input, rating circle, chips, range chip, day toggle, toggle (knob moves by translateX), segmented control, info sheet (one card holds the whole topic), modal, inline confirmation, bottom sheet, bottom navigation | Derived | 10 "Components" |
| DS-21 | The rating circle's glow is a deliberate exception and stays | Derived | 10 |
| DS-22 | **Motion is a closed list**: press scale 0.97 over 140ms (rows 0.99); toggle knob 21px over 160ms; crisis entry rise of 10px with fade, 260ms, 60ms stagger in a fixed order; bottom sheet 300ms on `easeDrawer`. Named curves `easeOut`, `easeInOut`, `easeDrawer` | Derived | 10 "Motion" |
| DS-23 | Never ease-in, never scale from zero, never over 300ms without a reason. **Under reduced motion, keep fades and drop movement**, press scaling included | Derived | 10, code `press_scale.dart` |
| DS-24 | The holding screen's breathing is the one standing exception. The toggle track and day toggle fill transitions also stay | Derived | 10 |
| DS-25 | Press feedback is a scale, not an ink ripple | Derived | code `meadow_theme.dart` |
| DS-26 | Icons are the design's own SVGs, drawn in `currentColor` and tinted from the palette at runtime. `eye.svg` was added to match `eye_off.svg` | Derived | assets |
| DS-27 | The design bundle is imported whole and never hand-edited. 10 holds the specification. The HTML outranks the rest of the bundle except on colour. The exported PNGs are stale | Derived | 10 |

## 12. Evaluation (RQ1)

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| EV-1 | 100 synthetic entries, 25 per class, from a matrix of stressor, persona and writing style. Malaysian context comes from content, in English. Generated one at a time, each reviewed by hand and screened for label keywords. Long entries are included so chunking is exercised | Locked | 11 |
| EV-2 | A second rater labels 20% (five per class); Cohen's Kappa gates the freeze | Locked | 11 |
| EV-3 | Metrics: accuracy, macro F1, per-class precision and recall, confusion matrix. **Suicidal recall is the priority** | Locked | 11 |
| EV-4 | Baseline: zero-shot `gpt-4o-mini` on the same entries. Base BERT is not a comparator | Locked | 11 |
| EV-5 | Evaluation runs through the same classification path as the live system, chunking included. A notebook such as Colab is acceptable | Locked | 11 |
| EV-6 | The model, prompts and matrix are recorded so the dataset is reproducible | Locked | 11 |
| EV-7 | The published 89.72% is a claim, never reported as this project's finding | Locked | 12 |

## 13. Conventions and process

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| CON-1 | British English in all copy, comments and docs | Locked | CLAUDE |
| CON-2 | **No em dashes anywhere**, code comments included | Locked | CLAUDE |
| CON-3 | Secrets live in `.env`, never committed. `.env.example` is allowed | Locked | CLAUDE, `.gitignore` |
| CON-4 | UI components stay presentational; pipeline and safety logic live on the backend | Locked | CLAUDE |
| CON-5 | Ask before adding a dependency, changing the schema, or touching the routing core | Locked | CLAUDE |
| CON-6 | Small, reviewable changes, since a supervisor and markers read the code | Locked | CLAUDE |
| CON-7 | A request that conflicts with a locked decision is flagged, never quietly resolved | Locked | CLAUDE |
| CON-8 | Requirement ids are quoted exactly, so `REQ_F301` greps from code and tests back to the spec | Derived | .claude/README |
| CON-9 | Every departure from CP1 is recorded in 13 with what to change in the chapter | Derived | 13 |
| CON-10 | Interface decisions go in the dated log in 10; check it before changing anything visual | Derived | CLAUDE, 10 |
| CON-11 | Lightened Agile: iterations, with supervisor meetings as sprint checkpoints | Locked | 01 |
| CON-12 | `.claude/` is tracked (specs, diagrams, design bundle). Design uploads, local settings and local skills are not | Derived | `.gitignore` |
| CON-13 | Development-only screens, such as the theme gallery, are removed before release | Derived | code `routes.dart` |

## 14. Platform and delivery

| # | Decision | Status | Source |
| --- | --- | --- | --- |
| PLAT-1 | **Android first**, delivered as an installable APK, the stricter target | Locked | CLAUDE |
| PLAT-2 | Application id `com.dylanyeo.meadow`, label "Meadow" | Derived | `android/app/build.gradle.kts`, manifest |
| PLAT-3 | Check on a real phone before release: light status bar icons on the crisis screens, the Android back button, Google sign-in package and SHA-1 registration, LAN access to the backend, reminder notifications | Derived | CLAUDE |

## 15. Flutter-only, not carried over

Listed so nothing is lost. The principle each one served is kept in the section shown.

| # | Flutter decision | Principle kept in |
| --- | --- | --- |
| FL-1 | Flutter and Dart as the client, with the CP1 Table 3.19 justification (React Native rejected) | Replaced by CP-1 |
| FL-2 | `go_router` with `StatefulShellRoute` | UI-1, UI-2, UI-3 |
| FL-3 | Packages `flutter_svg`, `device_preview`, `flutter_lints` | Re-decided in the migration plan |
| FL-4 | DevicePreview phone frame in debug builds, `--dart-define=DEVICE_PREVIEW` override | Re-decided in the migration plan |
| FL-5 | Day-to-day development in Chrome with `flutter run -d chrome`, APK built later | Re-decided in the migration plan |
| FL-6 | File paths `lib/theme/meadow_colors.dart` and `test/theme/*.dart` | DS-3, DS-5 |
| FL-7 | Material `ThemeData` mapping and the ink ripple switched off | DS-25 |
| FL-8 | Registering font licences with Flutter's licence registry | DS-17 |
| FL-9 | `MediaQuery.disableAnimations` for reduced motion | DS-23 |
| FL-10 | `AppServices` as an `InheritedWidget` service locator | API-11 |
| FL-11 | The generated Flutter platform folders (`android/`, `ios/`, `linux/`, `macos/` and the rest) | PLAT-2 |

## 16. Still open in the repo

Raised in the specification and not yet decided.

| # | Question | Source |
| --- | --- | --- |
| OPEN-1 | The exact predicate for the agreement flag. Proposed reading: the classifier points to distress when the top label is not Normal, the mood when distress is 3.0 or above | 03 |
| OPEN-2 | Whether the agreement flag is persisted | 03, 08 |
| OPEN-3 | Built-in quotes: a nullable `quotes.user_id`, or seeding every user their own copy | 08 note 4, 13 B2 |
| OPEN-4 | Whether `POST /check-ins` is one blocking request or submit-then-poll | 09 |
| OPEN-5 | Where the memory update runs (FastAPI `BackgroundTasks` suggested) | 09 |
| OPEN-6 | An API version prefix | 09 |
| OPEN-7 | Whether closing a check-in partway asks for confirmation, since nothing is saved on the device (DATA-13). Raised 4 October 2026, not logged | session notes, 4 Oct 2026 |
| OPEN-8 | Screen transitions are not on the closed motion list (DS-22), yet the navigation library animates them by default. CP1 §3.6.1 says only "transitions are gentle". Raised 4 October 2026, not logged | session notes, 4 Oct 2026; cp1 |
| OPEN-9 | **CP1 contradicts itself on threshold calibration.** §3.3.4 says any calibration uses "its own labelled data, kept separate from the evaluation set"; Table 4.2's activity 8.5 calibrates "against the computed metrics" from that set. Decide before the RQ1 results are written: no calibration, calibration on separate data, or calibration on the evaluation set with the overfitting risk stated | cp1, 15 October 2026 |
| OPEN-10 | **How a user's `profiles` row is first created.** UC001 says the system "stores the profile", and 09 has `PATCH /profile` to update it, but nothing creates the row, whose `name` is `not null`. For example, a database trigger on sign-up, or the backend creating it on the first onboarding save. Decide in week 5 | 06, 08, 09, roadmap |

## 17. Conflicts and rulings

Conflicts between the handoff and the repo, raised 15 October 2026.

| # | Conflict | Ruling |
| --- | --- | --- |
| R-1 | The handoff gives the app supabase-js "for auth and reads". API-3 (Locked) says the backend is the only part that reaches the database, and API-6 depends on it | **Repo kept**, CP-10 |
| R-2 | The handoff says empty states are not designed and must not be invented. UI-26 and UI-27 specify them, with copy, to be built directly | **Repo kept**, CP-11 |
| R-3 | The handoff puts screen specs and tokens in `docs/design/`. The repo's specification is 10, and the pasted token doc still carries the pre-d24 colours | **Repo kept**, CP-12 and CP-13 |
| R-4 | CP-2 keeps testing out of the report, while CP-3 keeps NF001 and NF003, whose response measures need measured timings and first-time users | **Not validated in CP2**, stated as a limitation, CP-15 |

## 18. Stale spots in the repo's own docs

Found by the audit and fixed on 15 October 2026. None changed a decision.

| Where | What was wrong | Fix |
| --- | --- | --- |
| 10, rating circle component | Quoted the old glow `rgba(110,156,124,.35)` | Now `sage` at 35% (`sageGlow`) |
| 10, "Implementation notes for Flutter" | Said "the twelve colour tokens", and was written for Flutter | Made stack-neutral, citing the 23 roles |
| 10, typography, motion, d23 | Named Flutter APIs | Made stack-neutral |
| 10, screen 22a | Said it needed a Claude Design pass first, which d23 replaced | Points to d23 |
| .claude/README | Said the decision log had 23 entries | 26 |
| 09, DASS-21 section | Called showing the bands an open question | Points to d14 |
| 09, constraints table | Said "the Flutter app" | "The app", with CP-10 |
| 02, 06, 07 | Name Flutter as the client, in Locked CP1 text | A CP2 note in each header, pointing to A5 in 13. The CP1 text is unchanged |
| README.md | Described a Flutter app | Rewritten |
