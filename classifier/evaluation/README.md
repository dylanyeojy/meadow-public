# RQ1 evaluation

How well does the fine-tuned MentalBERT classify private, student-style journal entries? The protocol is CP1 §3.7, transcribed in [.claude/11-evaluation-protocol.md](../../.claude/11-evaluation-protocol.md). This folder holds the dataset, the scripts that run it, and the results that go into the report.

| Folder | Holds |
| --- | --- |
| `dataset/` | The 100 synthetic entries (25 per class) with their labels, the second rater's labels for the 20% sample, and the generation matrix and prompt templates used to make them |
| `results/` | Metric outputs and figures for Chapter 4, for both MentalBERT and the zero-shot baseline |

## Rules from the protocol

- Entries pass through **the same classification code as the live service**, chunking included, so the evaluation measures what the app does.
- The routing thresholds (0.35, 0.15, 4.0) are **held fixed**. Nothing here tunes them to the results.
- **Suicidal recall is the priority metric.** Report it first.
- Record the model, the prompt templates and the matrix used to generate the entries, so the dataset can be reproduced.
- The published 89.72% accuracy is the model author's claim, never this project's finding.
