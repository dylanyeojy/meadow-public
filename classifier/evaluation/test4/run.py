"""Test 4: MentalHealthBERT on its author's own test set (design in test4/README.md).

Loads the 992-post test file from Hugging Face at a fixed revision and classifies every post
twice: cut to 128 tokens, as the model card describes, and through classify.py with rule A,
as the app does (EV-5). Then checks the author's training file for copies of the test posts.
Saves predictions and the leakage counts; computes no metrics itself (metrics.py does).

Run from the classifier folder, with the venv active:
    python evaluation/test4/run.py
A saved run is never replaced unless --overwrite is given.
"""

import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

import torch
import transformers
from datasets import load_dataset

HERE = Path(__file__).resolve().parent
EVALUATION_DIR = HERE.parent
sys.path.insert(0, str(EVALUATION_DIR.parent))  # so classify.py can be imported
from classify import LABELS, MODEL_DIR, WINDOW, Classifier  # noqa: E402

REPO = "ourafla/Mental-Health_Text-Classification_Dataset"
REVISION = "e47ef4f68a0d28d9f174cb8af2323400b14f1a73"
TEST_FILE = "mental_health_combined_test.csv"
TRAIN_FILE = "mental_heath_unbanlanced.csv"  # the author's spelling

WORK = HERE / "work"  # ignored by git: the posts themselves are not redistributed
DATASET = WORK / "dataset-test4.jsonl"
RESULTS = EVALUATION_DIR / "results"
RULE_A = RESULTS / "mentalbert-predictions-test4.json"
TRUNCATED = RESULTS / "mentalbert-predictions-test4-truncated.json"
LEAKAGE = RESULTS / "test4-leakage.json"

SHINGLE = 8       # words per n-gram in the near-copy check
NEAR_SHARE = 0.5  # share of a test post's n-grams found in one training post


def load(file):
    """One CSV from the dataset at the fixed revision, as a list of rows."""
    return list(load_dataset(REPO, data_files={"split": file}, revision=REVISION, split="split"))


def classify_truncated(classifier, text):
    """The author's setup: the first 126 tokens of text plus [CLS] and [SEP], classified once."""
    encoded = classifier.tokenizer(text, truncation=True, max_length=WINDOW, return_tensors="pt")
    with torch.no_grad():
        logits = classifier.model(**{k: v.to(classifier.device) for k, v in encoded.items()}).logits
    return dict(zip(LABELS, torch.softmax(logits, dim=-1)[0].tolist()))


def run_record(name, predictions, classifier):
    return {
        "model": MODEL_DIR.name, "pipeline": name, "window": WINDOW, "device": classifier.device,
        "torch": torch.__version__, "transformers": transformers.__version__,
        "dataset": f"{REPO}/{TEST_FILE}@{REVISION[:7]}", "entries": len(predictions),
        "chunked_entries": sum(p["chunk_count"] > 1 for p in predictions),
        "ran": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "predictions": predictions,
    }


def normalise(text):
    return " ".join(re.findall(r"[a-z0-9]+", text.lower()))


def shingles(words):
    return {" ".join(words[i:i + SHINGLE]) for i in range(len(words) - SHINGLE + 1)}


def leakage(entries):
    """Exact and near copies of the test posts in the training file."""
    train = load(TRAIN_FILE)
    print(f"Checking {len(train)} training posts for copies of the test posts")
    exact_index = defaultdict(list)
    for t in train:
        exact_index[normalise(t["text"])].append(t["status"].lower())

    test_shingles, owners = {}, defaultdict(set)
    for e in entries:
        s = shingles(normalise(e["text"]).split())
        test_shingles[e["id"]] = s
        for g in s:
            owners[g].add(e["id"])

    best = {}  # test id -> (largest share in one training post, that post's label)
    for t in train:
        hits = Counter()
        for g in shingles(normalise(t["text"]).split()):
            for owner in owners.get(g, ()):
                hits[owner] += 1
        for owner, n in hits.items():
            share = n / len(test_shingles[owner])
            if share > best.get(owner, (0, None))[0]:
                best[owner] = (share, t["status"].lower())

    rows = []
    for e in entries:
        exact = exact_index.get(normalise(e["text"]), [])
        share, near_label = best.get(e["id"], (0.0, None))
        rows.append({"id": e["id"], "label": e["label"], "exact": bool(exact),
                     "exact_labels": sorted(set(exact)), "best_share": round(share, 3),
                     "near": share >= NEAR_SHARE, "near_label": near_label if share >= NEAR_SHARE else None})
    return {"training_file": TRAIN_FILE, "training_posts": len(train), "shingle_words": SHINGLE,
            "near_share": NEAR_SHARE, "posts": rows}


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--overwrite", action="store_true", help="replace the saved runs")
    args = parser.parse_args()
    for path in (RULE_A, TRUNCATED, LEAKAGE):
        if path.exists() and not args.overwrite:
            sys.exit(f"{path.name} already exists. Pass --overwrite only to deliberately rerun.")

    classifier = Classifier()
    rows = load(TEST_FILE)
    entries = []
    for i, row in enumerate(rows, start=1):
        tokens = len(classifier.tokenizer(row["text"], add_special_tokens=False)["input_ids"])
        entries.append({"id": f"t4-{i:04d}", "label": row["status"].lower(), "text": row["text"],
                        "words": len(row["text"].split()), "tokens": tokens})
    print(f"Loaded {len(entries)} posts: {dict(Counter(e['label'] for e in entries))}")
    WORK.mkdir(exist_ok=True)
    DATASET.write_text("".join(json.dumps(e, ensure_ascii=False) + "\n" for e in entries), encoding="utf-8")

    print(f"Classifying on {classifier.device}")
    rule_a, truncated = [], []
    for e in entries:
        r = classifier.classify(e["text"])
        rule_a.append({"id": e["id"], "intended": e["label"], "predicted": r["top_label"].lower(),
                       "probabilities": r["probabilities"], "chunk_count": r["chunk_count"],
                       "chunk_probabilities": r["chunk_probabilities"]})
        t = classify_truncated(classifier, e["text"])
        truncated.append({"id": e["id"], "intended": e["label"], "predicted": max(t, key=t.get).lower(),
                          "probabilities": t, "chunk_count": 1, "chunk_probabilities": [t],
                          "tokens": e["tokens"]})

    # A post that fits in one chunk must get the same result both ways.
    worst = max(abs(a["probabilities"][c] - b["probabilities"][c])
                for a, b in zip(rule_a, truncated) if a["chunk_count"] == 1 for c in LABELS)
    assert worst < 1e-4, f"single-chunk posts differ between the two runs ({worst})"

    RULE_A.write_text(json.dumps(run_record("rule A, 126-token chunks", rule_a, classifier), indent=2), encoding="utf-8")
    TRUNCATED.write_text(json.dumps(run_record("truncated to 128 tokens", truncated, classifier), indent=2), encoding="utf-8")
    print(f"Saved results/{RULE_A.name} and results/{TRUNCATED.name} "
          f"({sum(p['chunk_count'] > 1 for p in rule_a)} posts over one chunk)")

    leak = leakage(entries)
    leak["revision"] = REVISION
    leak["made"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    LEAKAGE.write_text(json.dumps(leak, indent=1), encoding="utf-8")
    posts = leak["posts"]
    print(f"Leakage: {sum(p['exact'] for p in posts)} exact, {sum(p['near'] for p in posts)} near "
          f"(of {len(posts)}); saved results/{LEAKAGE.name}")


if __name__ == "__main__":
    main()
