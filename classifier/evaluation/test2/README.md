# Test 2: the same entries, with feelings expressed through the body

Test 1 is the frozen 100-entry dataset (`../dataset/`). Test 2 asks one question of the same entries: **if the writing expressed its feelings more through the body, would MentalHealthBERT classify it better?** Every entry is edited lightly, a few phrases swapped, and run through exactly the same classifier, chunking and rule A as Test 1. Each entry is then compared with its own edit.

This design was fixed on 21 November 2026, before any edit was generated or any result seen.

## Where the idea comes from

Two things from Test 1: the word-masking analysis (`../cross_test.py`) showed physical words ("chest", "tight", "heart", "racing") among those pushing the model hardest towards Anxiety; and Anxiety, the only class whose generation prompt asked for bodily signs, had the highest recall (0.80).

## What changes, and what does not

- **Every class is edited.** Anxiety, Depression and Suicidal entries get bodily expression of their own state. Normal entries get ordinary, passing physical detail (sore legs after futsal, a headache from the screen) as a **control**: if Normal entries start being read as Anxiety, the model is reacting to physical words, not to anxiety.
- **A swap re-expresses a feeling already in the entry.** "I couldn't stop thinking about it" might become "my chest stayed tight all night". Nothing new is claimed and no state is made stronger.
- **How many swaps:** 2 for brief entries, 3 for reflective and 4 for long, so the share of edited text is similar across lengths.
- **Length** stays within 10% of the original word count.
- **Kept the same:** names, places, events, facts, voice, tense and class. The label words the original prompts banned stay banned.
- **Suicidal entries:** their thoughts about death or not wanting to live are never edited, and no edit adds or strengthens one. Only the heaviness around them is put into the body. This keeps Test 2 a test of physical detail, not of explicit wording.
- **Guidance, not word lists.** Each class prompt gives the GAD-7 (Anxiety) or PHQ-9 (Depression items 1 to 8; Suicidal items 3, 4, 5 and 8) symptoms as background on how the state feels, and the editing model chooses the wording. The prompts give no example phrases, so the edits cannot copy them.

## How the edits are made

- **Model:** Claude Opus 5.5 (`claude-opus-5-5`), effort `high`, one independent request per entry through the Batch API, which runs no fallback model, so every edit comes from one named model.
- **Prompts:** `prompts/system.md` and one template per class. Each edit records a fingerprint of the prompts used.
- **The model returns only its swaps**, each an exact original phrase and its replacement, as structured output. The script applies them to the original text itself, so every word outside the swaps is untouched, whichever model made them.

## Checks, all automatic

There is no human review of the edits; the report says so. The script rejects an edit when:

- the number of swaps is wrong;
- an original phrase does not appear exactly once in the entry, or two originals overlap;
- the edited entry is more than 10% longer or shorter than the original;
- a banned label word appears;
- for a Suicidal entry, an original phrase contains a thought of death or of not wanting to live (the PHQ-9 item 9 list in `../lexicon.py`, plus "wake up", "without me", "anymore", "go on" and "keep going", which that list misses);
- in any entry, a replacement mentions death (the same item 9 list).

A rejected edit is generated once more with the same prompt. One that fails twice is flagged for the author to decide.

The script is `edit.py`: `submit`, `collect`, `status`, `freeze`, then `classify`. Its working record is `work/state.json`.

## What is compared

Test 2 runs through `../../classify.py` exactly as Test 1 did, and is scored with the same metrics and 95% intervals: accuracy, macro F1, per-class precision and recall with Suicidal first, and the confusion matrix. Because each Test 2 entry is an edit of a Test 1 entry, the comparison that matters most is **per entry**: how many went from wrong to right, and how many from right to wrong.

## Result

Accuracy fell from 0.55 to 0.51 (95% CI 0.41 to 0.61). Six entries went from wrong to right and ten from right to wrong, a difference that could easily arise by chance (McNemar's exact test, p = 0.45). Anxiety recall rose from 0.80 to 0.88, while Suicidal, Depression and Normal recall all fell. Bodily wording left the overall result unchanged and moved more entries towards Anxiety.

## Files

| Path | Holds |
| --- | --- |
| `prompts/` | The system prompt and the four class templates |
| `edit.py` | The script: `submit`, `collect`, `status`, `freeze`, `classify` |
| `work/state.json` | The record of every edit request and check |
| `dataset-test2.jsonl` | The edited entries, with their swaps |
| `../results/mentalbert-predictions-test2.json` | MentalHealthBERT's predictions on Test 2 |
