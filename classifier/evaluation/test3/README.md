# Test 3: the same entries, with feelings said in GAD-7 and PHQ-9 wording

Test 1 is the frozen 100-entry dataset (`../dataset/`). Test 2 (`../test2/`) re-expressed feelings through the body, in the editing model's own words, and did not change accuracy. Test 3 asks: **if the entries used the wording of the GAD-7 and PHQ-9 themselves, would MentalHealthBERT classify them better?** It is a keyword-sensitivity test: it shows how far the model depends on symptom vocabulary, not how it would do on real students' writing. Test 1 stays the headline result.

This design was fixed on 23 November 2026, before any edit was generated or any result seen.

## Where the idea comes from

Test 2's edits almost never used questionnaire wording: GAD-7 terms appeared in 2 of 72 Anxiety replacements, PHQ-9 terms in 4 of 78 Depression replacements. So Test 2 says nothing about lexicon wording. And the leading explanation for Test 1, that the model's training data taught it explicit wording, predicts that lexicon wording should help.

## What changes, and what does not

- **Every replacement must contain a term from its class's list**, the lists in `../lexicon.py`:
  - Anxiety: GAD-7.
  - Depression: PHQ-9 items 1 to 8.
  - Suicidal: PHQ-9 items 1 to 9, and **at least one swap re-says a thought of death the entry already contains in item 9 wording**. Unlike Test 2, those thoughts are edited, since saying them directly is what this test is about. No thought is added where the entry has none.
  - Normal, the control: GAD-7 and PHQ-9 items 1 to 8 words used in a light, passing sense ("a bit worried about the bus, then fine"). If Normal entries start being read as another class, the model is matching words, not meaning.
- **No item 9 wording** in Anxiety, Depression or Normal entries.
- **The prompts list the allowed words in full.** Here, unlike Test 2, copying the list is the point.
- **Kept from Test 2:** the same 100 original entries (not the Test 2 edits); 2 swaps for brief entries, 3 for reflective, 4 for long; length within 10%; names, places, events, voice and class unchanged; label words still banned.

## How the edits are made

Exactly as Test 2: Claude Opus 5.5 (`claude-opus-5-5`), effort `high`, one independent request per entry through the Batch API, which runs no fallback model. The model returns only its swaps and the script applies them. `edit.py` imports Test 2's script and changes only its paths, prompts and checks.

## Checks, all automatic

There is no human review of the edits. The script rejects an edit when the number of swaps is wrong; an original does not appear exactly once, or two overlap; the length changes by more than 10%; a banned label word appears; a replacement has no term from its class's list; a Suicidal edit has no item 9 replacement; or another class's replacement has item 9 wording. A rejected edit is generated once more; one that fails twice is flagged for the author.

## What is compared

The same classifier, chunking, rule A and metrics with 95% intervals. The main comparison is per entry against Test 1 (wrong to right against right to wrong, McNemar's exact test), with Test 2 alongside.

## Result

Accuracy rose slightly, from 0.55 to 0.58, but 19 entries went from wrong to right and 16 from right to wrong, so the change could be chance (McNemar's exact test, p = 0.74). The classes traded places. Depression recall rose from 0.40 to 0.76 and Anxiety recall to 0.96, while Normal recall fell from 0.76 to 0.32, with 15 Normal entries now read as Anxiety. Suicidal recall moved only from 0.24 to 0.28, and 13 of the 25 Suicidal entries were read as Depression, even though every one now stated a thought of death in PHQ-9 item 9 wording. Questionnaire wording reshuffled the errors between classes rather than reducing them.

## Files

| Path | Holds |
| --- | --- |
| `prompts/` | The system prompt and the four class templates |
| `edit.py` | The script: `submit`, `collect`, `status`, `freeze`, `classify` |
| `work/state.json` | The record of every edit request and check |
| `dataset-test3.jsonl` | The edited entries, with their swaps |
| `../results/mentalbert-predictions-test3.json` | MentalHealthBERT's predictions on Test 3 |
