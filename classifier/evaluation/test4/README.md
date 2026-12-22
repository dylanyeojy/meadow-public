# Test 4: MentalHealthBERT on the author's own test set

Suggested by the project supervisor. The design was fixed on 26 November 2026, before any result.

## Question

Does the model reach its published 89.72% accuracy on the test set its author reported it on? If it does, the gap to Test 1 (0.55) comes from how our entries are written, not from the model or this project's code. If it does not, the published figure itself is in doubt.

## Data

- `mental_health_combined_test.csv` from the Hugging Face dataset `ourafla/Mental-Health_Text-Classification_Dataset`, revision `e47ef4f68a0d28d9f174cb8af2323400b14f1a73`, loaded with `datasets.load_dataset`. The model card says the model was trained on this dataset and gives test results on 992 samples, 248 per class, which matches this file.
- 992 Reddit-style posts, columns `text` and `status`, 248 per class. Licence CC BY 4.0.
- The posts are not committed. `run.py` downloads them and writes a working copy to `test4/work/` (ignored by git). Results files hold entry ids (`t4-0001` to `t4-0992`, in file order), labels and probabilities, never text.
- Labels are taken as the author gives them. No relabelling and no review: this test checks the author's claim on the author's terms.

## Two runs

1. **Truncated, the author's setup.** The model card says inputs were cut to 128 tokens. Each post is cut to its first 126 tokens of text plus `[CLS]` and `[SEP]`, and classified once. This checks the 89.72% directly.
2. **Rule A, Meadow's setup.** Each post goes through `classify.py` exactly as the app's entries do: 126-token chunks, maximum P(Suicidal), mean of the other three. This shows what the live system would give.

Posts of 126 tokens or fewer get identical results in both runs; the script checks this.

## Leakage check

The training file, `mental_heath_unbanlanced.csv` (49,612 rows, same revision, although the dataset card states 48,945), is checked for the 992 test posts:

- **exact:** the same text after lowercasing and keeping only letters and digits;
- **near:** at least half of a test post's word 8-grams found in one training post (posts under 8 words: exact only).

Reported as counts per class, with whether the training copy carries the same label, and accuracy with and without the overlapping posts.

## Analyses, the same as Tests 1 to 3

Metrics with 95% intervals, the confusion matrix and the classifier-only routes (`metrics.py`); rules A to G, tokeniser and chunk statistics, accuracy by number of chunks, keyword density, word masking and the threshold sweep (`cross_test.py`). Persona, style and swaps do not apply.

Added for Test 4:

- accuracy and per-class recall for the truncated run beside rule A, overall and by number of chunks;
- accuracy with and without the label words the Test 1 generation prompt banned (`lexicon.py`, "generator-banned"), per class.

## Result

| Run | Accuracy | Macro F1 | Suicidal recall |
| --- | --- | --- | --- |
| Truncated, the author's setup | 0.90 | 0.90 | 0.98 |
| Rule A, Meadow's setup | 0.85 | 0.85 | 0.99 |

Truncated, the model comes close to its published 89.72%. The leakage check found that all 248 Suicidal posts and all 248 Normal posts are exact copies of posts in the training file, with the same labels, while no Anxiety or Depression post has a copy. Truncated, accuracy was 0.98 on the copied posts against 0.82 on the rest. The results are in `../results/mentalbert-predictions-test4-truncated.json`, `../results/mentalbert-predictions-test4.json` and `../results/test4-leakage.json`.

## Run

From the classifier folder, with the venv active:

    python evaluation/test4/run.py
    python evaluation/metrics.py
    python evaluation/cross_test.py
