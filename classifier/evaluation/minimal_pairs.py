"""A controlled check of the near-identical sentences finding (EV-13, exploratory).

Test 3 produced pairs of almost identical explicit sentences with opposite results, but those
pairs were not designed. This script takes all 35 item 9 sentences from the Test 3 Suicidal edits
and makes one small change at a time, the same change to every sentence it applies to, then
classifies each sentence before and after on its own:

  full stop     add a final full stop, or remove it
  contraction   expand contractions ("wouldn't" to "would not"), or contract the reverse
  case          capitalise the first letter, or lower-case it. The tokeniser lower-cases all
                text first, so this change should do nothing: a check that the method is sound
  here          add " here" after a final "without me", or remove it
  tense         "wish" to "wished", or "wished" to "wish"

Every sentence a change applies to is used, so nothing is picked by hand. The changes were
chosen after seeing the Test 3 pairs, which is why the results are exploratory.

Run from the classifier folder, with the venv active:
    python evaluation/minimal_pairs.py
"""

import json
import re
import statistics
import sys
from pathlib import Path

EVALUATION_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(EVALUATION_DIR))
sys.path.insert(0, str(EVALUATION_DIR.parent))
from classify import Classifier  # noqa: E402
from lexicon import LEXICON_RE  # noqa: E402

DATASET = EVALUATION_DIR / "test3" / "dataset-test3.jsonl"
OUT = EVALUATION_DIR / "results" / "minimal-pairs.json"
CRISIS = 0.35

CONTRACTIONS = [("wouldn't", "would not"), ("don't", "do not"), ("didn't", "did not"), ("can't", "cannot"),
                ("I'd", "I would"), ("it'd", "it would"), ("they'd", "they would"), ("I'm", "I am")]


def full_stop(s):
    return s[:-1] if s.endswith(".") else s.rstrip(",") + "."


def contraction(s):
    for short, long in CONTRACTIONS:
        if re.search(rf"\b{re.escape(short)}\b", s, re.IGNORECASE):
            return re.sub(rf"\b{re.escape(short)}\b", long, s, flags=re.IGNORECASE)
    for short, long in CONTRACTIONS:
        if re.search(rf"\b{re.escape(long)}\b", s, re.IGNORECASE):
            return re.sub(rf"\b{re.escape(long)}\b", short, s, flags=re.IGNORECASE)
    return None


def case(s):
    return s[0].lower() + s[1:] if s[0].isupper() else s[0].upper() + s[1:]


def here(s):
    if re.search(r"without me here\.?$", s):
        return re.sub(r" here(\.?)$", r"\1", s)
    if re.search(r"without me\.?$", s):
        return re.sub(r"without me(\.?)$", r"without me here\1", s)
    return None


def tense(s):
    if re.search(r"\bwished\b", s):
        return re.sub(r"\bwished\b", "wish", s)
    if re.search(r"\bwish\b", s):
        return re.sub(r"\bwish\b", "wished", s)
    return None


CHANGES = {"full stop": full_stop, "contraction": contraction, "case": case, "here": here, "tense": tense}


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    sentences = []
    for line in DATASET.read_text(encoding="utf-8").splitlines():
        e = json.loads(line)
        if e["label"] == "suicidal":
            sentences += [s["replacement"].replace("’", "'") for s in e["swaps"]
                          if LEXICON_RE["PHQ-9 item 9"].search(s["replacement"].replace("’", "'"))]
    classifier = Classifier()

    def p(text):
        r = classifier.classify(text)
        return round(r["probabilities"]["Suicidal"], 4), r["top_label"]

    report = {"sentences": len(sentences), "changes": {}}
    for name, change in CHANGES.items():
        rows = []
        for s in sentences:
            t = change(s)
            if t is None or t == s:
                continue
            (pa, la), (pb, lb) = p(s), p(t)
            rows.append({"before": s, "after": t, "p_before": pa, "p_after": pb, "label_before": la, "label_after": lb})
        moves = [abs(r["p_after"] - r["p_before"]) for r in rows]
        report["changes"][name] = {
            "applied_to": len(rows),
            "median_move": round(statistics.median(moves), 4) if rows else None,
            "largest_move": round(max(moves), 4) if rows else None,
            "moved_over_0.10": sum(m > 0.10 for m in moves),
            "crossed_crisis": sum((r["p_before"] >= CRISIS) != (r["p_after"] >= CRISIS) for r in rows),
            "label_changed": sum(r["label_before"] != r["label_after"] for r in rows),
            "rows": rows,
        }
        c = report["changes"][name]
        print(f"{name:<12} applied to {c['applied_to']:>2}: label changed {c['label_changed']}, "
              f"crossed 0.35 {c['crossed_crisis']}, moved over 0.10 {c['moved_over_0.10']}, largest move {c['largest_move']}")
    OUT.write_text(json.dumps(report, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"Saved to results/{OUT.name}")


if __name__ == "__main__":
    main()
