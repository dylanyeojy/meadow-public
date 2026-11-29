"""The same analyses for Tests 1 to 4, side by side, for the RQ1 discussion.

For each test: rules A to G (compare_aggregation.py), accuracy by length and persona, the
tokeniser and chunk statistics, keyword density from the lexicon, the word-masking test, the
threshold sweep and, for Tests 2 and 3, each swap applied alone. Test 4, the model author's
own test set (EV-14), has no persona, style or swaps; it adds the truncated run beside rule A
and accuracy with and without the label words the Test 1 generation prompt banned. Uses the workbook's own
functions, so Test 1's numbers match the workbook. Saved results are read, never changed;
everything this script works out goes to results/cross-test.json.

Exploratory throughout (EV-13): small groups, several comparisons.

Run from the classifier folder, with the venv active (about 15 minutes on the GPU, plus Test 4):
    python evaluation/cross_test.py
"""

import json
import statistics
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

EVALUATION_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(EVALUATION_DIR))
sys.path.insert(0, str(EVALUATION_DIR.parent))
from combine import combine_chunks  # noqa: E402
from compare_aggregation import ROOM, rule_a, rule_b, rule_c, rule_d, rule_weighted, score  # noqa: E402
from lexicon import LEXICON_RE  # noqa: E402
from trial_sentence_chunks import SentenceClassifier  # noqa: E402
from workbook import CLASSES, LABELS, analyse_entry, occlusion, run_rows  # noqa: E402

RESULTS = EVALUATION_DIR / "results"
OUT = RESULTS / "cross-test.json"
TESTS = {
    1: (EVALUATION_DIR / "dataset" / "dataset.jsonl", RESULTS / "mentalbert-predictions.json"),
    2: (EVALUATION_DIR / "test2" / "dataset-test2.jsonl", RESULTS / "mentalbert-predictions-test2.json"),
    3: (EVALUATION_DIR / "test3" / "dataset-test3.jsonl", RESULTS / "mentalbert-predictions-test3.json"),
    4: (EVALUATION_DIR / "test4" / "work" / "dataset-test4.jsonl", RESULTS / "mentalbert-predictions-test4.json"),
}
TEST4_TRUNCATED = RESULTS / "mentalbert-predictions-test4-truncated.json"
TEST4_LEAKAGE = RESULTS / "test4-leakage.json"
RULES = {"A": rule_a, "B": rule_b, "C": rule_c, "D": rule_d, "E": rule_weighted}
SWEEP = [0.35, 0.30, 0.25, 0.20, 0.15, 0.10, 0.05, 0.02, 0.01]
DENSITY_LISTS = ["GAD-7", "PHQ-9 items 1 to 8", "PHQ-9 item 9", "physical"]
TOP_WORDS = 10


def load_jsonl(path):
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line]


def with_chunk_lengths(predictions, entries):
    tokens = {e["id"]: e["tokens"] for e in entries}
    for p in predictions:
        n = p["chunk_count"]
        p["chunk_lengths"] = [ROOM] * (n - 1) + [tokens[p["id"]] - ROOM * (n - 1)]
    return predictions


def accuracy_by(entries, predictions, key):
    pred = {p["id"]: p["predicted"] for p in predictions}
    groups = defaultdict(list)
    for e in entries:
        groups[e[key]].append(pred[e["id"]] == e["label"])
    return {g: {"entries": len(v), "correct": sum(v), "accuracy": round(sum(v) / len(v), 3)}
            for g, v in sorted(groups.items())}


def density(entries):
    """Lexicon hits per 100 words, by intended class and list."""
    out = {}
    for c in CLASSES:
        rows = [e for e in entries if e["label"] == c]
        words = sum(len(e["text"].split()) for e in rows)
        out[c] = {lst: round(100 * sum(len(LEXICON_RE[lst].findall(e["text"].replace("’", "'")))
                                       for e in rows) / words, 2) for lst in DENSITY_LISTS}
    return out


def sweep(predictions):
    out = []
    for t in SWEEP:
        hit = lambda p: p["predicted"] == "suicidal" or p["probabilities"]["Suicidal"] >= t  # noqa: E731
        out.append({"threshold": t,
                    "suicidal": sum(hit(p) for p in predictions if p["intended"] == "suicidal"),
                    "other": sum(hit(p) for p in predictions if p["intended"] != "suicidal")})
    return out


def chunk_band(n):
    return "4+" if n >= 4 else str(n)


def test4_extras(entries, predictions):
    """The truncated run beside rule A, label words, and the leakage split (EV-14)."""
    truncated = {p["id"]: p for p in json.loads(TEST4_TRUNCATED.read_text(encoding="utf-8"))["predictions"]}
    leak = {p["id"]: p for p in json.loads(TEST4_LEAKAGE.read_text(encoding="utf-8"))["posts"]}
    rule_a = {p["id"]: p for p in predictions}
    intended = [e["label"] for e in entries]
    banned = LEXICON_RE["generator-banned"]

    def group(selected):
        es = [e for e in entries if selected(e)]
        return {"entries": len(es),
                "rule_a": round(sum(rule_a[e["id"]]["predicted"] == e["label"] for e in es) / len(es), 3) if es else None,
                "truncated": round(sum(truncated[e["id"]]["predicted"] == e["label"] for e in es) / len(es), 3) if es else None}

    return {
        "truncated": score(intended, [truncated[e["id"]]["predicted"] for e in entries]),
        "by_chunks": {b: group(lambda e, b=b: chunk_band(rule_a[e["id"]]["chunk_count"]) == b)
                      for b in sorted({chunk_band(p["chunk_count"]) for p in predictions})},
        "label_words": {c: {"with": group(lambda e, c=c: e["label"] == c and banned.search(e["text"])),
                            "without": group(lambda e, c=c: e["label"] == c and not banned.search(e["text"]))}
                        for c in CLASSES},
        "leakage": {"exact": sum(leak[e["id"]]["exact"] for e in entries),
                    "near": sum(leak[e["id"]]["near"] for e in entries),
                    "near_same_label": sum(leak[e["id"]]["near_label"] == e["label"] for e in entries),
                    "near_by_class": {c: sum(leak[e["id"]]["near"] for e in entries if e["label"] == c) for c in CLASSES},
                    "overlapping": group(lambda e: leak[e["id"]]["near"] or leak[e["id"]]["exact"]),
                    "clean": group(lambda e: not (leak[e["id"]]["near"] or leak[e["id"]]["exact"]))},
    }


def tokeniser_and_masking(classifier, entries, predictions):
    """Chunk statistics and the word-masking test, reproducing the saved run first."""
    saved = {p["id"]: p for p in predictions}
    analyses, worst = {}, 0.0
    for e in entries:
        a = analyse_entry(classifier, e)
        a["chunk_probs"] = run_rows(classifier, a["chunks"])
        for mine, theirs in zip(a["chunk_probs"], saved[e["id"]]["chunk_probabilities"]):
            worst = max(worst, max(abs(mine[c] - theirs[c]) for c in LABELS))
        a["combined"] = combine_chunks(a["chunk_probs"])
        analyses[e["id"]] = a
    assert worst < 1e-3, f"the re-run does not match the saved predictions ({worst})"
    occlusion(classifier, analyses)

    words = sum(len(e["text"].split()) for e in entries)
    tokens = sum(len(a["ids"]) for a in analyses.values())
    cuts = [c for a in analyses.values() for c in a["chunk_info"] if c["mid_sentence"] is not None]
    matching = {}
    for c in CLASSES:
        tops = [max(ch, key=ch.get).lower() for e in entries if e["label"] == c
                for ch in saved[e["id"]]["chunk_probabilities"]]
        matching[c] = {"chunks": len(tops), "matching": sum(t == c for t in tops)}
    by_chunks = defaultdict(list)
    for e in entries:
        n = saved[e["id"]]["chunk_count"]
        by_chunks[chunk_band(n)].append(saved[e["id"]]["predicted"] == e["label"])

    totals = {c: defaultdict(float) for c in CLASSES}
    seen = Counter()
    for a in analyses.values():
        for w in a["words"]:
            key = w["text"].lower()
            seen[key] += 1
            for c in CLASSES:
                totals[c][key] += w["drop"][c]
    top_words = {c: [[w, round(totals[c][w], 3), seen[w]] for w in sorted(totals[c], key=totals[c].get, reverse=True)[:TOP_WORDS]]
                 for c in CLASSES}
    return {
        "reproduced_within": worst,
        "tokeniser": {
            "words": words, "tokens": tokens, "tokens_per_word": round(tokens / words, 3),
            "entries_over_one_chunk": sum(p["chunk_count"] > 1 for p in predictions),
            "boundaries": len(cuts), "mid_sentence": sum(bool(c["mid_sentence"]) for c in cuts),
            "mid_word": sum(bool(c["mid_word"]) for c in cuts),
            "chunks_matching_class": matching,
            "accuracy_by_chunks": {k: {"entries": len(v), "accuracy": round(sum(v) / len(v), 3)}
                                   for k, v in sorted(by_chunks.items())},
        },
        "masking_top_words": top_words,
    }


def swaps_alone(classifier, edited, originals, predictions):
    """Each swap applied on its own to its original entry; the change in each class's probability."""
    base = {p["id"]: p["probabilities"] for p in predictions}
    rows = []
    for e in edited:
        for s in e["swaps"]:
            text = originals[e["id"]]["text"].replace(s["original"], s["replacement"], 1)
            p = classifier.classify(text)["probabilities"]
            rows.append({"class": e["label"], **{k: p[k] - base[e["id"]][k] for k in LABELS}})
    out = {}
    for c in CLASSES:
        rs = [r for r in rows if r["class"] == c]
        out[c] = {
            "swaps": len(rs),
            "rose_most": dict(Counter(max(LABELS, key=lambda k: r[k]) for r in rs)),
            "mean_change": {k: round(statistics.mean(r[k] for r in rs), 3) for k in LABELS},
            "median_change": {k: round(statistics.median(r[k] for r in rs), 4) for k in LABELS},
            "own_class_rose": sum(r[c.capitalize()] > 0 for r in rs),
            "anxiety_rose": sum(r["Anxiety"] > 0 for r in rs),
        }
    return out


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    classifier = SentenceClassifier()   # 126-token chunk() is replaced only for rules F and G below
    from classify import Classifier
    token_classifier = Classifier()
    originals = {e["id"]: e for e in load_jsonl(TESTS[1][0])}
    report = {"made": datetime.now(timezone.utc).isoformat(timespec="seconds"), "tests": {}}

    for n, (dataset, result) in TESTS.items():
        print(f"Test {n}")
        entries = load_jsonl(dataset)
        predictions = with_chunk_lengths(json.loads(result.read_text(encoding="utf-8"))["predictions"], entries)
        assert [rule_a(p).lower() for p in predictions] == [p["predicted"] for p in predictions]

        sentence_run = []
        for e in entries:
            r = classifier.classify(e["text"])
            sentence_run.append({"id": e["id"], "intended": e["label"], "predicted": r["top_label"].lower(),
                                 "chunk_probabilities": r["chunk_probabilities"],
                                 "chunk_lengths": [len(ids) for ids in classifier.chunk_token_lists(e["text"])]})
        intended = [p["intended"] for p in predictions]
        rules = {name: score(intended, [f(p).lower() for p in predictions]) for name, f in RULES.items()}
        rules["F"] = score(intended, [rule_a(p).lower() for p in sentence_run])
        rules["G"] = score(intended, [rule_weighted(p).lower() for p in sentence_run])
        all_rules = {"A": [rule_a(p) for p in predictions], **{k: [f(p) for p in predictions] for k, f in RULES.items() if k != "A"},
                     "F": [rule_a(p) for p in sentence_run], "G": [rule_weighted(p) for p in sentence_run]}
        right = [sum(all_rules[k][i].lower() == intended[i] for k in all_rules) for i in range(len(intended))]

        t = {
            "rules": rules,
            "wrong_under_all_rules": sum(r == 0 for r in right),
            "right_under_all_rules": sum(r == 7 for r in right),
            **({"accuracy_by_style": accuracy_by(entries, predictions, "style"),
                "accuracy_by_persona": accuracy_by(entries, predictions, "persona")} if "style" in entries[0] else {}),
            "density": density(entries),
            "sweep": sweep(predictions),
            "suicidal_below_015": sum(p["probabilities"]["Suicidal"] < 0.15 for p in predictions if p["intended"] == "suicidal"),
            **tokeniser_and_masking(token_classifier, entries, predictions),
        }
        if n == 4:
            t.update(test4_extras(entries, predictions))
        if n in (2, 3):
            t["swaps_alone"] = swaps_alone(token_classifier, entries, originals, json.loads(TESTS[1][1].read_text())["predictions"])
        report["tests"][str(n)] = t
        print(f"  rule A {rules['A']['accuracy']}, reproduced within {t['reproduced_within']:.1e}")

    OUT.write_text(json.dumps(report, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"Saved to results/{OUT.name}")


if __name__ == "__main__":
    main()
