"""Check that the cloud server's CPU gives the same results as the laptop GPU.

The RQ1 evaluation ran MentalBERT on the laptop GPU (results/mentalbert-predictions.json).
The deployed classifier runs on the cloud server's CPU (CP-62), with the same weights
(checksums compared on 10 December 2026). This script classifies the same 100 entries
on the current device with the same classify.py code, then compares, entry by entry,
the top label, the four probabilities and the side of the routing thresholds on which
P(Suicidal) falls (0.15 and 0.35, the working defaults in the routing core).
It computes no RQ1 metric; interpreting the result is Dylan's (CP-29).

Run on the server, from the classifier folder:
    .venv/bin/python evaluation/compare_devices.py
A saved comparison is never replaced unless --overwrite is given.
"""

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import torch
import transformers

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))  # so classify.py can be imported
from classify import Classifier  # noqa: E402

EVALUATION_DIR = Path(__file__).resolve().parent
DATASET = EVALUATION_DIR / "dataset" / "dataset.jsonl"
REFERENCE = EVALUATION_DIR / "results" / "mentalbert-predictions.json"
RESULT = EVALUATION_DIR / "results" / "device-comparison.json"

# The P(Suicidal) thresholds the routing core uses (Heightened-caution and Crisis).
SUICIDAL_THRESHOLDS = [0.15, 0.35]


def threshold_band(p_suicidal):
    """How many routing thresholds P(Suicidal) reaches: 0, 1 or 2."""
    reached = [t for t in SUICIDAL_THRESHOLDS if p_suicidal >= t]
    return len(reached)


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--overwrite", action="store_true", help="replace the saved comparison")
    args = parser.parse_args()
    if RESULT.exists() and not args.overwrite:
        sys.exit(f"{RESULT.name} already exists. Pass --overwrite only to deliberately rerun.")

    reference = json.loads(REFERENCE.read_text(encoding="utf-8"))
    reference_by_id = {p["id"]: p for p in reference["predictions"]}
    entries = [json.loads(line) for line in DATASET.read_text(encoding="utf-8").splitlines() if line]

    classifier = Classifier()
    print(f"Classifying {len(entries)} entries on {classifier.device}; reference ran on {reference['device']}")

    rows = []
    for entry in entries:
        result = classifier.classify(entry["text"])
        before = reference_by_id[entry["id"]]

        label_now = result["top_label"].lower()
        label_before = before["predicted"]

        differences = {}
        for name, value in result["probabilities"].items():
            differences[name] = abs(value - before["probabilities"][name])
        largest_difference = max(differences.values())

        band_now = threshold_band(result["probabilities"]["Suicidal"])
        band_before = threshold_band(before["probabilities"]["Suicidal"])

        rows.append({
            "id": entry["id"],
            "label_reference": label_before,
            "label_this_device": label_now,
            "label_match": label_now == label_before,
            "chunk_count_match": result["chunk_count"] == before["chunk_count"],
            "largest_probability_difference": largest_difference,
            "suicidal_threshold_side_match": band_now == band_before,
        })

    largest_overall = max(row["largest_probability_difference"] for row in rows)
    summary = {
        "entries": len(rows),
        "labels_matching": sum(row["label_match"] for row in rows),
        "chunk_counts_matching": sum(row["chunk_count_match"] for row in rows),
        "suicidal_threshold_sides_matching": sum(row["suicidal_threshold_side_match"] for row in rows),
        "largest_probability_difference": largest_overall,
    }

    run = {
        "reference": {
            "file": REFERENCE.name,
            "device": reference["device"],
            "torch": reference["torch"],
            "transformers": reference["transformers"],
            "ran": reference["ran"],
        },
        "this_device": {
            "device": classifier.device,
            "torch": torch.__version__,
            "transformers": transformers.__version__,
            "ran": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        },
        "suicidal_thresholds": SUICIDAL_THRESHOLDS,
        "summary": summary,
        "entries": rows,
    }
    RESULT.write_text(json.dumps(run, indent=2), encoding="utf-8")

    print(f"Labels matching: {summary['labels_matching']} of {summary['entries']}")
    print(f"Chunk counts matching: {summary['chunk_counts_matching']} of {summary['entries']}")
    print(f"P(Suicidal) on the same side of both thresholds: {summary['suicidal_threshold_sides_matching']} of {summary['entries']}")
    print(f"Largest probability difference: {largest_overall:.2e}")
    print(f"Saved to results/{RESULT.name}")


if __name__ == "__main__":
    main()
