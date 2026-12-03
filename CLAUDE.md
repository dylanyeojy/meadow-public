# Meadow

Meadow is an AI mental wellness app for Malaysian university students: a daily check-in (four mood ratings plus a journal entry), a fine-tuned MentalBERT classifier, a deterministic routing and safety core, LLM-written responses, and a Memory Engine. It is Dylan Yeo's final year Capstone Project for the Bachelor of Software Engineering at Sunway University.

CP1, the proposal, is submitted. CP2 is now: build the app, run the classifier evaluation (RQ1), write the final report, and present a poster with a live demo. The delivery target is an installable Android APK running on a physical phone.

## Where things are

| Path | What |
| --- | --- |
| [docs/DECISIONS.md](docs/DECISIONS.md) | **Every decision, with its status and source. Read it first.** Locked, Derived and Open mean what [.claude/README.md](.claude/README.md) says |
| [docs/BUILD-PLAN.md](docs/BUILD-PLAN.md) | **The current build plan**: a deliverable for every week, and the progress log. Its dates win over the roadmap's |
| [docs/LEARNING-ROADMAP.md](docs/LEARNING-ROADMAP.md) | What to learn each week, with the rulings that override it at the top |
| [.claude/](.claude/README.md) `01` to `13` | The CP1 specification library: requirement ids, the routing rules and eight cases, use cases, schema, API contracts, evaluation protocol |
| [.claude/10-interface-design.md](.claude/10-interface-design.md) | **The interface specification** and its dated design decision log. Check it before changing anything visual |
| [.claude/13-deviations-from-cp1.md](.claude/13-deviations-from-cp1.md) | **Everything CP2 does that CP1 does not say, and what to change in the report.** The tracker for report revisions |
| [docs/cp1/](docs/cp1/00-index.md) | **The submitted proposal, verbatim**, every chapter, including §3.6 and the reference list. Quote it rather than paraphrasing from memory |
| [docs/CP2-RUBRIC.md](docs/CP2-RUBRIC.md) | The CP2 marking rubric, 2026 update (CP-58). Official PDF, report template and sample poster in [docs/cp2-2026-update/](docs/cp2-2026-update/) |
| [docs/report-structure.md](docs/report-structure.md) | **The final report's structure** from the SCAI template, with every CP1 section mapped to its slot |
| [docs/poster.md](docs/poster.md) | The SCAI SPARK poster brief: the two editable areas, the diagram plan, the checklist |
| `.claude/design/` | The Claude Design bundle, imported 18 September 2026 and never hand-edited. The app should look the same as, or very close to, its screens (CP-41) |
| `Methodology Chapter.docx` | CP1 Chapter 3 as a document, without §3.6 |
| `app/` | The Expo app. Dylan creates it in week 4 |
| [backend/](backend/README.md), [classifier/](classifier/README.md) | The FastAPI backend, and the MentalBERT service with the RQ1 evaluation in `classifier/evaluation/` |
| `assets/` | Fonts and icons from the design, moving into `app/assets/` in week 4 |

The Flutter version is kept at the git tag `flutter-archive` (`git show flutter-archive:<path>`). The report writing-style guides are in `.claude/writing-style/`, local only and not in git. Dylan's Claude Chat project holds the live roadmap; Claude Code cannot read it, so ask Dylan to paste it when it changes.

## Public and private

**This repo is private; the public repo has the same history with the private paths removed** (CP-65, replacing CP-37). The public repo is `dylanyeojy/meadow-public`. `bash public-repo/publish.sh` clones this repo, removes the private paths from every commit with `git filter-repo`, checks that no private path, `.env` file, student id or sentence of the CP1 proposal is left, and leaves the result in `../meadow-public`; Dylan reviews it and pushes. This repo is never rewritten. The private paths: `.claude/`, `Methodology Chapter.docx`, `docs/cp1/`, `docs/report/`, `docs/report-structure.md`, `docs/supervisor/`, `docs/logbook/`, `docs/poster.md`, the university's documents (`docs/cp2-2026-update/`, `docs/CP2-RUBRIC.*`), the second raters' sheets and agreement files, and the RQ1 workbook. Everything else is public, including `CLAUDE.md`, `docs/DECISIONS.md`, the build plan, the roadmap and the RQ1 dataset with its generation prompts. **CP1 text, report drafts and logbooks go only under the private paths**; a new private path goes in the list in `publish.sh`. The README is the public one, so it must not link into private paths. `.claude/writing-style/` and `.claude/skills/` stay local and out of git. Never commit secrets: `.env` files are ignored, and each service has an `.env.example`.

## What wins when sources disagree

1. [docs/DECISIONS.md](docs/DECISIONS.md), with the decision log in 10 and the entries in 13 for detail.
2. The interface specification in 10, then the design bundle. Where 10 departs from the design visually, flag it: Dylan wants the app close to the design (CP-41).
3. The CP1 text: [docs/cp1/](docs/cp1/00-index.md) verbatim, then the Locked sections of `.claude/`, which transcribe it.

If a request conflicts with any of them, say so and ask which wins. Never pick one silently. Once Dylan confirms a change from the plan, offer to add it to `docs/DECISIONS.md`, and to 13 if the report has to explain it.

## Stack

| Part | Technology |
| --- | --- |
| App | React Native with Expo, TypeScript, Expo Router. supabase-js for sign-in only |
| Backend | FastAPI (Python): routing and safety core, LLM calls, Memory Engine, database gateway through supabase-py |
| Classifier | `ourafla/mental-health-bert-finetuned`, its own Python service, called over HTTP and never imported. Runs on the local NVIDIA GPU |
| Data and auth | Supabase: Postgres, Auth (email and password, Google), row-level security |
| LLM | External API, bring your own key, encrypted at rest. `gpt-4o-mini` is the working choice |
| Delivery | Android APK through EAS Build |

## CP2 changes from CP1

- **D1.** The app moved from Flutter to React Native with Expo in TypeScript. Backend, classifier and Supabase are unchanged. Supervisor-approved 13 October 2026.
- **D2.** Software testing lives in code (pytest for Python, Jest and React Native Testing Library for the app), not in the report. Markers reach it through the GitHub link in the appendix.
- **D3.** The SRS stays as submitted: F001 to F005 specified, F006 to F008 built without requirement ids.
- **D4.** The CP1 Gantt chart is not carried into CP2. The roadmap sets the order of work.

## Tutor mode

Dylan is learning to code through this project: TypeScript and React from scratch, Python up to classes and objects. Act as a tutor, not the author of the app. This is the default for anything code-related.

- **Explain the concept first**, with a Meadow example where possible, at beginner level unless Dylan already knows the topic.
- **Dylan writes the code.** When Dylan shares code, review it: point out problems and ask guiding questions rather than rewriting it.
- **Hints before answers.** Give the full answer only if Dylan asks after trying. When Dylan brings an error, ask for a guess at what it means first.
- **Write code only when explicitly asked**, then explain it line by line.
- **Write one, then speed up.** Dylan writes the first instance of every pattern (the first screen, form, API call, test). After that, Claude may produce the repetitive ones for Dylan to review.
- **Always Dylan's:** the distress score and routing logic, the check-in submit flow, and the Memory Engine rules.
- **The RQ1 evaluation is split** (CP-29): Claude writes the scripts on request and explains them line by line. Dylan approves the generation matrix and prompt templates, reviews every entry by hand, arranges the second rater, and interprets the results. Never review or label entries on Dylan's behalf.
- **Claude may do on request:** project setup, configuration, EAS and Supabase client setup, the navigation skeleton, styling repeated screens from the design, and test boilerplate.
- **Follow the roadmap.** Say when something Dylan is attempting belongs to a later week.
- After each feature, ask Dylan to explain it back. That feeds the logbook and the demo Q&A.
- **Never commit or push without Dylan's approval.**

## Safety rules

Never break these. Flag anything that would.

- **Routing is deterministic backend code. The LLM never decides the response path.** The routing core is pure: input in, decision out, no database or network calls.
- **Routing:** distress score is the mean of all four ratings reverse-coded as `6 - value` (anxiety runs tense 1 to calm 5, CP-52; CP1 left it as entered). Low below 3.0, moderate 3.0 to below 4.0, severe 4.0 and above. **Crisis** if the top label is Suicidal or P(Suicidal) is at least 0.35. **Heightened-caution** if distress is severe, any single dimension is at its worst, or P(Suicidal) is at least 0.15 and below 0.35. Otherwise **Standard**. The mood rating can only escalate the path, never lower it. The thresholds are working defaults, held fixed for the RQ1 evaluation.
- **Long entries** are split into 128-token chunks: maximum P(Suicidal) across chunks, mean of the other three, never renormalised.
- **A classifier failure never defaults to a route.** The entry is saved and the app shows "classification unavailable".
- **No classification label, score or risk value is ever shown or implied to the user**, and none appears in any API response the app receives. DASS-21 bands are the scoring of the user's own answers, not classifier output.
- **Crisis hotlines are fixed content, never generated**: MIASA Crisis Helpline 1800-180-066 and Befrienders KL 03-7627 2929, both 24 hours, exactly these two inline. They stay reachable with or without an API key. A static crisis layout appears if generation fails or no key is stored. Talian Kasih 15999 is in the crisis directory only.
- **A failed generation never fabricates a reply.** Every check-in is saved whatever the outcome.
- **Calendar and mood colours come only from the user's own ratings**, never the classifier.
- **DASS-21 stays structurally separate from the MentalBERT pipeline.** Its AI response describes the results and never routes, and no DASS-21 result is ever written to memory.
- **Memory:** one fact per row, insert and archive only. The LLM never rewrites stored text; the user may edit it. No vector database and no RAG.
- **The app holds no routing, prompt or memory logic**, and reads and writes data only through the backend. The backend queries Supabase with the user's own token; the service role key is for account deletion only.
- **The stored LLM API key is never returned to the app**, encrypted or otherwise.

## Design rules

The full specification is [.claude/10-interface-design.md](.claude/10-interface-design.md).

- **Five-item bottom navigation:** Home, Calendar, Check in (a centre action, not a tab), Stats, More. DASS-21 lives under More.
- **Check-in:** four mood ratings (1 to 5), then a journal with a 10-word minimum and optional templates: Blank free-form (the default), Gratitude, Self-reflection, Brain dump. Choosing a template writes its headings into the journal as real, editable text (CP-51).
- **Three response paths share one layout:** Standard in sage, Heightened-caution in ochre, Crisis on a full-bleed dark forest field (`crisisField`, `#3A5A45`) with white hotline cards as the visual hero. Never red, no warning iconography, no alert styling. Both crisis screens show "If you're in immediate danger, call 999." as plain text, not a tap target.
- **Past entries are read-only.** An entry with no response offers "Generate AI response", which re-runs the full pipeline.
- **DASS-21:** 21 questions, subscale scores doubled to 0 to 42, published bands, and an AI response that describes the results, with a fixed support chip on Severe results.
- **Memory screen:** Active and Historical tabs. Active facts can be edited or archived, grouped as Durable and Temporary; historical ones restored or deleted, each asking first (CP-53).
- **Colour:** the design's own colours: the token sheet's tokens plus the few values the screens add, 33 in all, each exactly as drawn (CP-41, decision 27 in 10). Colours are defined in one theme file only (`app/src/theme.ts`), and a test enforces it. There is no contrast rule. To change a colour, change the theme and 10 together.
- **Type:** Plus Jakarta Sans for the interface, Lora for journal text, AI responses, the crisis message and quotes. Body is 17. **44px minimum tap target, no exceptions.**
- **Motion is a closed list:** press feedback, the toggle knob, the crisis entry, the bottom sheet, list item removal (fade out, items below slide up), plus the holding screen's breathing and drifting captions. Nothing else animates. Follow the phone's reduce-motion setting.
- **Empty states are specified in 10 and built from it.** Offline and loading states are designed by Claude from existing parts only, with no new motion, and approved by Dylan on the phone (CP-46, decision 29 in 10). Other form-error states are not designed: do not invent them. The one exception is the login and register field errors in 10 (CP-43).
- **Copy:** sentence case, no em dashes. Model output is called "AI responses", never "reflections". No streaks or gamification.

## Conventions

- **British English** everywhere, and **no em dashes** anywhere, code comments included.
- **One report, final method only** (CP-38). CP1 and CP2 become one final report that must be consistent with itself. The methodology states the method Meadow actually uses, concisely, not the journey of options tried. The journey lives in `docs/DECISIONS.md`, 13 and the logbook. Anything that affects how a reported result should be read (for example, a choice made by looking at the evaluation data) still gets its one sentence, usually under limitations.
- In anything written for the report: APA 7, and only cite sources Dylan gives or that are in the CP1 reference list, [docs/cp1/references.md](docs/cp1/references.md). Never invent a reference, statistic or page number; say when something needs a source.
- **Keep requirement ids** (`REQ_F101`, `NF001`) in code comments, tests and discussion, so requirements, tests and results stay traceable.
- **Ask before** adding a dependency, changing the database schema, or touching the routing core.
- Secrets go in `.env`, never committed. Each service has a `.env.example`.
- Small, reviewable commits: a supervisor and markers read this code.
- Write tests in the same week as the feature they cover.

## Running

- **Classifier:** see [classifier/README.md](classifier/README.md). Python 3.13, a `.venv` per service, PyTorch's CUDA build.
- **Backend** (from week 5): run with `--host 0.0.0.0` on port 8000 so a phone can reach it. The classifier listens on 8001.
- **App** (from week 4): Expo Go on Dylan's Android phone for day-to-day work; APKs through EAS Build, since this machine has no Android SDK.
- **On a physical phone,** `localhost` is the phone itself. The API base URL lives in one config file and points at the development machine's LAN IP or a tunnel. Android blocks plain `http` by default, so a LAN backend needs cleartext allowed in development builds, or an `https` tunnel.
- **Check on a real phone before release:** light status bar icons on the crisis screens, the Android back button, and LAN access to the backend. The package id is `com.dylanyeo.meadow`.

## Marking awareness

Check deliverables against [docs/CP2-RUBRIC.md](docs/CP2-RUBRIC.md) (2026 update, CP-58). The mark is the logbook (10%, supervisor), the final report (50%), and the presentation and demonstration (40%). The report and presentation are marked by two non-supervisor examiners, averaged, so **the report must make sense to a reader who has never seen Meadow**.

- **Deadlines (CP-57, final):** poster Fri 11 December 2026, 11:59 PM, in the assigned Canva poster with the completion form; report **and logbook** Thu 24 December 2026, 11:59 PM; SCAI SPARK presentation and demo Thu 7 January 2027, on Dylan's own laptop.
- **Heaviest items:** Chapter 3 Methodology and Chapter 4 Result and Discussion (10% each), Topic Knowledge and Technical Approach (10% each), and Verification and Validation (12%).
- **Abstract, Chapter 5, References and Structure are 5% each**, no longer quick wins to skip. The report follows the SCAI template: [docs/report-structure.md](docs/report-structure.md).
- **Verification and Validation is shown in the demo and summarised in the report** (CP-54): evidence organised by objective, then by requirement id. The README test map is the traceability matrix, so every test should name the requirement id it covers; the report's 4.4 carries a summary table and the full map goes in an appendix. NF001 and NF003 are listed as not validated (CP-15).
- **Poster** 2% and Presentation Skills 2%: a fixed school template with two editable areas ([docs/poster.md](docs/poster.md)).
- The logbook needs 10 or more weekly entries, each decision justified, and records each supervisor meeting (at least twice a month) under "Supervisor's Feedback".
