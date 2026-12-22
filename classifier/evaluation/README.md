# RQ1 evaluation

How well does MentalHealthBERT (`ourafla/mental-health-bert-finetuned`) classify private, student-style journal entries? This folder holds the test dataset, how it was made and checked, the scripts that ran the evaluation, and their results.

## Results at a glance

| Dataset | Accuracy | Macro F1 | Suicidal recall |
| --- | --- | --- | --- |
| **Test 1:** 100 synthetic student entries, 25 per class | 0.55 (95% CI 0.45 to 0.64) | 0.52 | 0.24 (6 of 25) |
| Test 2: the same entries, feelings put into bodily wording | 0.51 | 0.48 | 0.20 |
| Test 3: the same entries, feelings put into GAD-7 and PHQ-9 wording | 0.58 | 0.54 | 0.28 |
| Test 4: the model author's own test set, 992 posts, cut to 128 tokens | 0.90 | 0.90 | 0.98 |
| Test 4, through Meadow's chunking | 0.85 | 0.85 | 0.99 |
| GPT-5.4 zero-shot baseline on Test 1, class definitions given | 1.00 | 1.00 | 1.00 |
| GPT-5.4 zero-shot baseline on Test 1, labels only | 0.98 | 0.98 | 1.00 |

Neither reworded copy changed accuracy by more than chance (McNemar's exact test, p = 0.45 for Test 2 and p = 0.74 for Test 3). On the author's test set, every Suicidal and Normal post is an exact copy of a post in the author's published training file; accuracy was 0.98 on those posts against 0.82 on the rest. The full metrics, with 95% intervals, are in `results/metrics.json` and `results/cross-test.json`.

**Suicidal recall is the priority metric**, since a missed Suicidal entry is the costly error. The published 89.72% accuracy is the model author's claim, which Test 4 checks.

## What is where

| Path | Holds |
| --- | --- |
| [dataset/](dataset/README.md) | **The frozen Test 1 dataset**, `dataset.jsonl`, and its dataset card. Never edited |
| `generation/` | How the entries were made: the generation matrix (`matrix.json`), the prompts (`prompts/`), `generate.py`, and `work/`, the record of the run, including the blind review sheets and the 8-entry pilot |
| [test2/](test2/README.md), [test3/](test3/README.md) | The two reworded copies of Test 1: prompts, edit script and edited datasets |
| [test4/](test4/README.md) | The run on the model author's test set |
| `baseline/` | The two system prompts for the GPT-5.4 baseline |
| `results/` | Every prediction file and computed result |

The second raters' sheets and the per-entry results workbook are kept out of this repository: the sheets are the raters' own work, and the workbook holds the text of the Test 4 posts.

## The scripts

Run from `classifier/`, with the venv active.

| Script | What it does |
| --- | --- |
| `generation/generate.py` | Generates the Test 1 entries through the Batch API, writes blind review sheets, applies the review, and freezes the dataset |
| `label_check.py` | Checks the model's label order on obvious sentences (`label-check-sentences.txt`) |
| `run_mentalbert.py` | Runs MentalHealthBERT over the dataset through the service's own `classify.py`, chunking included |
| `run_baseline.py` | Runs the zero-shot GPT-5.4 baseline with both system prompts |
| `metrics.py` | Accuracy, macro F1, per-class precision and recall, confusion matrices and the classifier-only routes for every test |
| `intervals.py` | 95% Wilson intervals for proportions and bootstrap intervals for macro F1, used by `metrics.py` |
| `cross_test.py` | The same further analyses for Tests 1 to 4 side by side: chunking rules, token statistics, keyword density, word masking and a threshold sweep |
| `compare_aggregation.py` | Compares ways of combining chunk probabilities into one result |
| `minimal_pairs.py` | A controlled check on near-identical sentences |
| `second_rater.py` | Builds the second raters' sheets and computes Cohen's Kappa |
| `lexicon.py` | The keyword lists (GAD-7, PHQ-9 and the generator's banned label words) shared by the other scripts |
| `workbook.py` | Builds the per-entry results workbook |
| `tokeniser_check.py` | Shows how the tokeniser splits a sentence |
| `trial_sentence_chunks.py` | A trial of chunking at sentence boundaries |
| `compare_devices.py` | Checks that the cloud server's CPU gives the same results as the laptop GPU |

## How the dataset was made

1. `python evaluation/generation/generate.py submit` sends one batch request per entry that still needs one. Add `--pilot` for the 8-entry pilot.
2. `python evaluation/generation/generate.py collect` writes a **blind** review sheet: entry text only, shuffled, under anonymous item numbers.
3. In the sheet, the author chose the label for each entry, and flagged any entry that read as implausible or could be classified from a single word.
4. `python evaluation/generation/generate.py apply` reads the labels. An entry passes when the label matches its intended class and nothing is flagged. `submit` then regenerates the rejects, until every class has 25.
5. `python evaluation/generation/generate.py freeze` writes `dataset/dataset.jsonl`, and never overwrites it with anything different.

`status` shows where every entry stands and the cost so far.

## How the labels were checked

Two independent second raters each labelled 20 different entries, 5 per class, without seeing the intended labels. Cohen's Kappa measured their agreement with the intended labels against a bar set beforehand, κ ≥ 0.60. Rater 1 reached κ = 0.67 (15 of 20). Rater 2, after a calibration session on the pilot entries, reached κ = 0.87 (18 of 20).

## Rules the evaluation follows

- Entries pass through **the same classification code as the live service**, chunking included, so the evaluation measures what the app does.
- The routing thresholds on P(Suicidal), 0.35 and 0.15, are held fixed. The evaluation uses the classifier alone, so the mood ratings play no part.
- Results describe the frozen dataset exactly. Nothing in `dataset/` is edited after freezing.
