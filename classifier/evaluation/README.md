# RQ1 evaluation

How well does the fine-tuned MentalBERT classify private, student-style journal entries? The protocol is Section 3.7 of the project proposal. This folder holds the dataset, the scripts that run it, and the results that go into the report.

| Folder | Holds |
| --- | --- |
| `generation/` | How the entries are made: the generation matrix (`matrix.json`: 5 stressors, 3 personas, 3 writing styles), the shared system prompt and one prompt template per class (`prompts/`), and the generation script |
| `dataset/` | The 100 synthetic entries (25 per class) with their labels and matrix combinations, and the second rater's labels for the 20% sample |
| `results/` | Metric outputs and figures for Chapter 4, for both MentalBERT and the zero-shot baseline |

## Making the dataset

From `classifier/`, with the venv active. Add `--pilot` to every command to run the 8-entry pilot first; it is kept in `dataset/pilot/`, apart from the dataset.

1. `python evaluation/generation/generate.py submit` sends one batch request per entry that still needs one.
2. `python evaluation/generation/generate.py collect`, once the batch has finished (usually within an hour), writes `dataset/review-round-N.xlsx`.
3. Open the sheet, choose **pass** or **reject** for each entry, add a note to every reject, then save and close it.
4. `python evaluation/generation/generate.py apply` reads the decisions into `dataset/entries.jsonl`. Then `submit` again regenerates the rejects with the same combination and event, until every class has 25.

`status` shows where every entry stands and the cost so far. Every generation, rejected ones included, stays in `dataset/state.json`, so the report can say how many were made and why some failed.

## Rules from the protocol

- Entries pass through **the same classification code as the live service**, chunking included, so the evaluation measures what the app does.
- The routing thresholds (0.35, 0.15, 4.0) are **held fixed**. Nothing here tunes them to the results.
- **Suicidal recall is the priority metric.** Report it first.
- Record the model, the prompt templates and the matrix used to generate the entries, so the dataset can be reproduced.
- The published 89.72% accuracy is the model author's claim, never this project's finding.
