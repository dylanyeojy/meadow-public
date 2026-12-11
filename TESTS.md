# Tests

Meadow is verified by three automated suites, and by a live demonstration for what only a person using the phone can show. Every automated test names the requirement it covers in its own name, such as `test_req_f304_crisis_corroborated`, so a requirement can be traced to its tests with a text search.

| Suite | What it covers | Tests |
| --- | --- | --- |
| `backend/tests/` (pytest) | The routing and safety core, the check-in pipeline, LLM calls, the Memory Engine, every endpoint, the encrypted API key, the response prompts' guardrails, account deletion, DASS-21, quotes | 330 |
| `classifier/tests/` (pytest) | The classifier service's endpoints, splitting long entries into 128-token chunks and combining their scores | 24 |
| `app/__tests__/` (Jest with React Native Testing Library) | What only the app enforces: the onboarding disclaimer, the 10-word journal minimum, the fixed crisis content, the Memory screen's confirmations, colours from one theme file, one check-in a day on Home, the centre button and the submit, the busy screen, the Google AI Studio link | 53 |

All 407 passed on 12 December 2026.

## Running the tests

Each Python service has its own virtual environment. Run its tests with that environment's Python, from inside its folder, so whichever environment happens to be activated does not matter:

```
cd backend
.venv\Scripts\python -m pytest
```

```
cd classifier
.venv\Scripts\python -m pytest
```

The classifier's tests load the real MentalBERT model, so they take about two minutes. If the classifier service is running on the same GPU, stop it first, or the second copy of the model may not fit in memory.

```
cd app
npm test
```

Useful options for pytest: `-v` lists every test by name, `-k memory` runs only tests with "memory" in the name, and a file path such as `tests\test_routing.py` runs one file. The tests use fakes for Supabase, the classifier and the LLM, so none of them needs a network connection, a database or an API key.

## How to read the map

| Evidence | Meaning |
| --- | --- |
| **Test** | Checked by the automated tests named in the row |
| **Demo** | Shown on the phone in the demonstration, because it depends on a real device, a real account or a person reading the screen |
| **Not built** | Specified but deliberately left out, as a stated limitation |
| **Not measured** | A target that needs timed sessions with first-time users, which this project did not run |

The requirement ids are those of the Software Requirements Specification. F006 to F008 were specified as functions without numbered requirements, and are listed by function.

## General

| Requirement | Evidence | Where |
| --- | --- | --- |
| `REQ_F001` A signed-in session for every feature | Test, Demo | `backend/tests/test_check_ins.py`: `test_req_f001_no_token_is_rejected`. Demo: a signed-out user only sees sign-in |
| `REQ_F002` Each user reaches only their own data | Test | `backend/tests/test_history.py`: `test_req_f002_list_uses_the_users_token_and_id`, `test_req_f002_detail_uses_the_users_token_and_id`, `test_req_f002_today_uses_the_users_token_and_id`, `test_req_f002_missing_or_someone_elses_entry_is_404`, `test_req_f002_deleting_a_missing_or_someone_elses_entry_is_404`. `test_profile.py`: `test_req_f002_get_reads_with_the_users_token_and_own_id`, `test_req_f002_patch_writes_with_the_users_token`. `test_memories.py`: `test_req_f002_list_uses_the_users_token_and_id_newest_first`, `test_req_f002_edit_touches_only_the_users_active_fact`, `test_edit_of_a_missing_historical_or_someone_elses_fact_is_404`. `test_retry.py`: `test_req_f002_retry_reads_with_the_users_token_and_id`, `test_req_f002_missing_or_someone_elses_entry_is_404`. The row-level security policies themselves are in `backend/db/schema.sql` |
| `REQ_F003` Crisis resources always reachable | Test, Demo | `app/__tests__/crisis.test.tsx`: the bundled crisis directory tests. Demo: More, then Crisis resources, with and without a connection |

## F001 Authentication and onboarding

| Requirement | Evidence | Where |
| --- | --- | --- |
| `REQ_F101` Register with email and password | Demo | Supabase Auth |
| `REQ_F102` Google sign-in | Not built | Cut to protect the core features; email and password is the only sign-in |
| `REQ_F103` Sign in a returning user | Test, Demo | `backend/tests/test_check_ins.py`: `test_req_f001_no_token_is_rejected`. Demo: sign in, sign out |
| `REQ_F104` Reject invalid credentials and say so | Demo | The login screen's field errors |
| `REQ_F105` Non-diagnostic disclaimer, accepted before going on, naming Google Gemini and what its free tier may do with entries (PR-12) | Test | `app/__tests__/onboarding-welcome.test.tsx`: all four tests |
| `REQ_F106` Capture name, university, course and year | Test | `backend/tests/test_profile.py`: `test_req_f106_onboarding_save_creates_the_row_for_this_user`, `test_req_f106_a_first_save_without_a_name_is_422`, `test_req_f106_a_later_edit_updates_only_the_changed_field`, `test_req_f106_no_profile_yet_is_404_so_the_app_opens_onboarding`, `test_req_f106_returns_the_saved_profile` |
| `REQ_F107` Configure reminder times or skip | Test | `backend/tests/test_profile.py`: `test_req_f107_saves_reminder_settings_without_resending_the_name`, `test_req_f107_skipped_reminders_read_as_off`. The settings are saved; no notification is sent |
| `REQ_F108` Home after sign-in or onboarding | Demo | |

## F002 Daily check-in

| Requirement | Evidence | Where |
| --- | --- | --- |
| `REQ_F201` Start a check-in from Home | Demo | |
| `REQ_F202` Four ratings, 1 to 5 | Test, Demo | `backend/tests/test_check_ins.py`: `test_req_f202_rating_outside_1_to_5_is_rejected` |
| `REQ_F203` A journal entry with every check-in | Test, Demo | `backend/tests/test_check_ins.py`: `test_req_f309_check_in_is_saved_as_entered_for_this_user` |
| `REQ_F204` Reject a journal under 10 words | Test | `backend/tests/test_check_ins.py`: `test_req_f204_journal_under_10_words_is_rejected`, `test_req_f204_exactly_10_words_across_lines_is_accepted`. `app/__tests__/journal-word-gate.test.tsx`: all twelve tests, including that a template's fixed headings do not count (CP-68, CP-70) |
| `REQ_F205` Optional templates, free-form by default | Test, Demo | `backend/tests/test_check_ins.py`: `test_req_f205_unknown_template_is_rejected`. `app/__tests__/journal-word-gate.test.tsx`: the templates tests (fixed headings, sent under their headings) |
| `REQ_F206` Ratings and journal go to risk assessment and response | Test | `backend/tests/test_check_ins.py`: `test_req_f301_classifier_is_sent_the_journal_text`. `test_prompts.py`: `test_llm3_user_message_carries_the_ratings_indicators_memory_and_journal` |
| One check-in per Malaysian day (no SRS id; deleting today's entry reopens the day) | Test, Demo | `backend/tests/test_check_ins.py`: `test_daily_limit_second_check_in_same_day_is_409_and_nothing_saved`, `test_daily_limit_lookup_covers_the_malaysian_day`, `test_daily_limit_first_check_in_after_malaysian_midnight_is_accepted`, `test_daily_limit_a_day_whose_entry_was_deleted_accepts_a_new_one`. `test_history.py`: `test_daily_limit_today_returns_the_id_of_todays_entry`, `test_daily_limit_today_is_null_with_no_entry`. `test_retry.py`: `test_daily_limit_does_not_block_a_retry_of_todays_entry`. `app/__tests__/home-today.test.tsx`, `use-today-check-in.test.tsx`, `bottom-nav.test.tsx` and `processing-409.test.tsx`: all their tests. Demo: after a check-in, Home shows "You've checked in today" and the centre button opens today's entry |

## F003 Risk assessment and response

| Requirement | Evidence | Where |
| --- | --- | --- |
| `REQ_F301` Every entry goes to the classifier, all four probabilities back | Test | `backend/tests/test_check_ins.py`: `test_req_f301_classifier_is_sent_the_journal_text`. `test_classifier_client.py`: `test_returns_the_four_probabilities`, `test_sends_the_journal_text_only`. `classifier/tests/test_service.py`: `test_req_f301_returns_all_four_probabilities_and_the_chunks`, `test_health_says_whether_the_model_is_loaded`, `test_there_must_be_text_to_classify` |
| `REQ_F302` Long entries in 128-token chunks: highest Suicidal, mean of the rest | Test | `classifier/tests/test_classify.py`: all four tests. `classifier/tests/test_combine.py`: all twelve tests. `classifier/tests/test_service.py`: `test_req_f302_the_real_model_through_the_endpoint` |
| `REQ_F303` One distress score from the four ratings | Test | `backend/tests/test_routing.py`: `test_req_f303_all_best_ratings_give_distress_1`, `test_req_f303_all_worst_ratings_give_distress_5`, `test_req_f303_anxiety_is_reverse_coded`, `test_cp47_distress_3_0_points_to_distress` |
| `REQ_F304` The path is chosen by deterministic code | Test | `backend/tests/test_routing.py`: every `test_req_f304_` test (16), covering each case of the routing table and the threshold boundaries. `test_check_ins.py`: `test_req_f304_route_and_classification_are_stored_on_the_same_row` |
| `REQ_F305` The classifier alone can escalate to Crisis | Test | `backend/tests/test_routing.py`: `test_req_f305_crisis_probability_with_normal_label_is_crisis`, `test_req_f305_suicidal_label_below_threshold_is_still_crisis`, `test_req_f305_suicidal_label_with_best_mood_is_crisis` |
| `REQ_F306` Memory and identity read before the prompt | Test | `backend/tests/test_memory.py`: all seven tests |
| `REQ_F307` A personalised response shaped by the path | Test | `backend/tests/test_check_ins.py`: `test_req_f307_llm_gets_the_routed_prompt_and_the_journal`, `test_req_f307_reply_is_saved_and_shown`. `test_llm_client.py`: `test_req_f307_returns_the_trimmed_reply_and_sends_the_key`. `test_prompts.py`: `test_llm2_one_base_then_the_path_then_the_tone`, `test_every_table_3_2_case_has_a_tone` |
| `REQ_F308` Memory updated after a successful response | Test | `backend/tests/test_check_ins.py`: `test_req_f308_memory_update_is_scheduled_after_every_generated_reply`, `test_req_f308_no_memory_update_without_a_generated_reply`. `test_retry.py`: `test_req_f308_retry_schedules_the_memory_update`. `test_llm_client.py`: the three `test_req_f308_` tests. `test_memory_update.py`: all its tests (see the Memory Engine rules below) |
| `REQ_F309` Every check-in saved, whatever the outcome | Test | `backend/tests/test_check_ins.py`: `test_req_f309_check_in_is_saved_as_entered_for_this_user`, `test_req_f309_check_in_is_saved_whatever_the_outcome` |
| `REQ_F310` A failed response is a clear message, never a made-up reply | Test | `backend/tests/test_check_ins.py`: `test_req_f310_standard_failure_gets_generation_failed`, `test_req_f310_heightened_failure_gets_the_supportive_fallback`. `test_llm_client.py`: `test_req_f310_any_failure_is_none`. A busy provider (HTTP 503) on a standard check-in gets the busy screen, with no immediate retry (CP-79): `test_check_ins.py`: `test_req_f310_a_busy_provider_on_the_standard_path_gets_provider_busy`, `test_req_f310_a_busy_provider_never_changes_the_heightened_or_crisis_layout`; `test_llm_client.py`: `test_req_f310_a_busy_provider_is_marked_busy_and_tried_only_once`, `test_req_f310_other_failures_are_not_marked_busy`; `app/__tests__/provider-busy.test.tsx`: all three tests |
| `REQ_F311` A message when the classifier gives no result | Test | `backend/tests/test_check_ins.py`: `test_req_f311_classifier_failure_saves_without_a_route`. `test_classifier_client.py`: all six `test_req_f311_` tests. `test_retry.py`: `test_req_f311_classifier_still_down_is_retryable_again`. `classifier/tests/test_service.py`: `test_req_f311_before_the_model_loads_it_is_an_error_not_a_guess` |
| `REQ_F312` Retry an entry with no response, from the top | Test, Demo | `backend/tests/test_retry.py`: the four `test_req_f312_` tests, `test_retry_id_must_be_a_uuid`. `test_history.py`: `test_req_f312_stored_display_reopens_as_on_the_day` |

## F004 Safety escalation

| Requirement | Evidence | Where |
| --- | --- | --- |
| `REQ_F401` A structured safety response on the Crisis path | Test, Demo | `backend/tests/test_check_ins.py`: `test_req_f401_crisis_reply_comes_with_the_two_fixed_hotlines` |
| `REQ_F402` Hedged, non-diagnostic wording that encourages help | Demo | The wording comes from the Crisis prompt in `backend/prompts.py`; whether a reply reads as hedged is judged by reading it, not by a unit test |
| `REQ_F403` The two 24-hour hotlines inline with every safety response | Test | `backend/tests/test_check_ins.py`: `test_req_f401_crisis_reply_comes_with_the_two_fixed_hotlines`. `test_history.py`: `test_req_f403_a_crisis_entry_always_carries_the_hotlines`. `app/__tests__/crisis.test.tsx`: `REQ_F403: the crisis group has exactly MIASA and Befrienders KL`, `REQ_F405: with no AI response, both hotlines still show` |
| `REQ_F404` Hotlines are fixed content, never generated | Test | `backend/tests/test_prompts.py`: `test_req_f404_no_prompt_contains_a_hotline_number`. `app/__tests__/crisis.test.tsx`: `REQ_F404: tapping a hotline dials its number`, `the 999 line is plain text, not a tap target` |
| `REQ_F405` The static crisis layout when no response can be written | Test, Demo | `backend/tests/test_check_ins.py`: `test_req_f405_keyless_crisis_shows_the_static_crisis_layout`, `test_req_f405_failed_crisis_generation_shows_the_static_crisis_layout`. `test_history.py`: `test_req_f405_a_crisis_entry_with_no_reply_is_the_static_layout_and_retryable`. `test_retry.py`: `test_req_f405_keyless_crisis_retry_is_the_static_layout`. `test_api_key.py`: the two `test_req_f405_` tests. `app/__tests__/crisis.test.tsx`: `REQ_F405: with no AI response, both hotlines still show` |
| `REQ_F406` The safety response is short, with no conversation | Test | `backend/tests/test_prompts.py`: `test_req_f406_only_the_ordinary_paths_ask_for_a_small_idea` |

## F005 Memory management

| Requirement | Evidence | Where |
| --- | --- | --- |
| `REQ_F501` Show active and historical facts | Test | `backend/tests/test_memories.py`: `test_req_f501_list_returns_active_and_historical_facts`, `test_an_empty_memory_is_an_empty_list`, `test_list_never_sends_expires_on_or_user_id`. `app/__tests__/memory-screen.test.tsx`: `REQ_F501: one request fills both tabs` |
| `REQ_F502` Edit a stored fact | Test | `backend/tests/test_memories.py`: `test_req_f502_edit_saves_the_users_text`, `test_req_f502_edit_can_change_the_category`, `test_req_f502_a_blank_or_unknown_edit_is_rejected`, `test_cp48_edit_moves_updated_at_and_clears_expires_on`, `test_the_id_must_be_a_uuid`. `app/__tests__/memory-screen.test.tsx`: `REQ_F502: an edit saves the user's own text` |
| `REQ_F503` Confirm before deleting a fact | Test | `backend/tests/test_memories.py`: `test_cp53_delete_removes_a_historical_fact`, `test_cp53_an_active_fact_cannot_be_deleted`. `app/__tests__/memory-screen.test.tsx`: the three `REQ_F503` tests, `CP-53: active facts offer no delete` |
| `REQ_F504` Identity fields read-only on the Memory screen | Test, Demo | `app/__tests__/memory-screen.test.tsx`: `REQ_F504: identity fields never appear on the Memory screen` |
| `REQ_F505` Archived facts kept as reviewable history | Test | `backend/tests/test_memories.py`: `test_req_f505_restore_brings_a_historical_fact_back`, `test_cp48_restore_moves_updated_at_and_clears_expires_on`, `test_cp53_archive_changes_only_the_status`, `test_restore_of_a_fact_that_is_not_historical_is_404`, `test_archive_of_a_fact_that_is_not_active_is_404`. `app/__tests__/memory-screen.test.tsx`: `REQ_F505: a historical fact is restored after confirming`, `CP-53: an active fact is archived at once, with no confirmation` |

## F006 to F008

| Function | Evidence | Where |
| --- | --- | --- |
| F006 Progress and history | Test, Demo | `backend/tests/test_history.py`: the five `test_f006_` tests, `test_delete_removes_the_users_own_entry`, `test_delete_id_must_be_a_uuid`, `test_detail_id_must_be_a_uuid`. Demo: Home, Calendar, Stats and day detail |
| F007 Periodic assessment (DASS-21) | Test, Demo | `backend/tests/test_dass21.py`: all its tests. Scoring and the published band boundaries (`test_dass3_`, `test_dass4_`), the support flag (`test_dass7_`), the AI response that compares in code and never diagnoses (`test_dass5_`), the keyless, failed and retry states (`test_dass6_`), 21 answers of 0 to 3 only (`test_dass2_`), and that it is never classified, routed or written to memory (every endpoint test) |
| F008 Support and settings | Test, Demo | `backend/tests/test_account.py`: all four tests (delete account). `test_quotes.py`: all its tests (the five starter quotes and editing them). `test_profile.py`: `test_cp71_a_new_profile_gets_the_starter_quotes_and_a_later_edit_does_not`. `test_api_key.py`: all twelve tests. `test_check_ins.py`: `test_llm9_no_key_saves_and_points_to_the_key_field`. `test_profile.py`: the `REQ_F107` tests. `app/__tests__/crisis.test.tsx`: the directory tests |

## Non-functional requirements

| Requirement | Evidence | Where |
| --- | --- | --- |
| `NF001` Performance | Not measured | Needs timed check-ins under a defined load |
| `NF002` Security: each user's data isolated, the API key never in plain text | Test | Every `REQ_F002` test above. `backend/tests/test_api_key.py`: `test_nf002_a_key_is_never_stored_as_plain_text`, `test_nf002_put_stores_the_key_encrypted`, `test_data10_put_never_sends_the_key_back`, `test_put_rejects_what_is_not_a_key_without_echoing_it`, `test_an_encrypted_key_decrypts_to_the_same_key`, `test_a_value_written_under_another_encryption_key_is_no_key`, `test_an_altered_value_is_no_key`. `test_profile.py`: `test_nf002_a_stored_key_shows_only_as_has_api_key`. `test_check_ins.py`: `test_nf002_database_is_reached_with_the_users_own_token`. The row-level security policies are not run against a live database by these tests |
| `NF003` Usability | Not measured | Needs timed sessions with first-time users |
| `NF004` Availability: no check-in lost and no reply made up when a service fails | Test | The `REQ_F309`, `REQ_F310`, `REQ_F311` and `REQ_F405` tests above. `backend/tests/test_memory_update.py`: `test_mem7_a_failed_update_call_writes_nothing`, `test_mem7_an_error_is_logged_not_raised` |

## Safety and design rules

These rules come from the design rather than a numbered requirement.

| Rule | Where |
| --- | --- |
| No classification label, score or route is ever sent to the app | `backend/tests/test_check_ins.py`: `test_reply_carries_no_label_score_or_route`. `test_history.py`: `test_no_label_score_or_route_reaches_the_app` |
| Routing is deterministic: the same input always gives the same path | `backend/tests/test_routing.py`: `test_req_f304_same_input_gives_same_decision` |
| Memory Engine: facts are only inserted, archived or reaffirmed, and their text is never rewritten by the LLM | `backend/tests/test_memory_update.py`: the `test_mem4_` tests |
| Memory Engine: unknown ids ignored, a 50-fact ceiling, dated and 60-day expiry | `backend/tests/test_memory_update.py`: the `test_mem8_`, `test_mem9_` and `test_mem10_` tests, and the tests of new facts and expiry dates |
| Memory never records self-harm or a diagnosis, and the update call never sees the classifier's label | `backend/tests/test_memory_update.py`: `test_cp61_prompt_keeps_self_harm_and_diagnoses_out_of_memory`, `test_cp61_update_call_is_never_sent_the_classifier_label` |
| Every response prompt keeps the reply on the user's wellbeing, never gives or repeats means of self-harm, and is not overridden by the entry (LLM-14). Whether the model obeys is checked by hand in the demo (LLM-12) | `backend/tests/test_prompts.py`: `test_llm14_every_prompt_carries_the_guardrails` (all seven cases), `test_llm14_crisis_reply_never_names_a_method` |
| Prompts and journal text are logged only when switched on, for development | `backend/tests/test_llm_client.py`: `test_prompts_are_logged_only_when_switched_on` |
| A failed LLM call logs its reason (status code or error type), never the key or the reply | `backend/tests/test_llm_client.py`: `test_a_failed_call_logs_its_status_code_but_never_the_key_or_body`, `test_a_failed_request_logs_the_error_type` |
| Every colour comes from one theme file | `app/__tests__/theme.test.ts` |
| One logo, the fern in the meadow, on the login tile, with the splash's soft shadow and no border (decision 48 in 10, CP-77) | `app/__tests__/meadow-logo.test.tsx`: all three tests |
| The launch fade is 250ms in a built app and never set in Expo Go | `app/__tests__/launch-fade.test.ts`: both tests |
| Profile's key section links "Google AI Studio" to its API key page, and names check-ins and DASS-21 results (CP-79) | `app/__tests__/profile-key-link.test.tsx`: both tests |
| The key decides the provider: Gemini by default, an OpenAI key (`sk-`) still goes to OpenAI, and both get the same request (LLM-13) | `backend/tests/test_llm_client.py`: the four `test_llm13_` tests |
