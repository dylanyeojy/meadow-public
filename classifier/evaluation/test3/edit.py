"""RQ1 Test 3: edit the frozen entries so their feelings are said in GAD-7 and PHQ-9 wording, then
classify the edits exactly as Test 1 was classified. The design is fixed in README.md (EV-12).

The same steps as Test 2, run from the classifier folder with the venv active:
  python evaluation/test3/edit.py submit     (--ids normal-01 anxiety-01 ... sends only those)
  python evaluation/test3/edit.py collect
  python evaluation/test3/edit.py status
  python evaluation/test3/edit.py freeze     writes test3/dataset-test3.jsonl
  python evaluation/test3/edit.py classify   writes results/mentalbert-predictions-test3.json

Everything except the paths, the prompts and the checks is Test 2's edit.py, imported as it is:
the same model, effort, swap counts, length limit, retry and batch handling.
"""

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "test2"))
sys.path.insert(0, str(HERE.parent))
import edit as base  # noqa: E402  Test 2's script
from lexicon import LEXICON_RE  # noqa: E402  the same lists as the workbook's lexicon sheet

# Test 3's own files. Test 2's functions read these module settings when they run.
base.HERE = HERE
base.DATASET = HERE / "dataset-test3.jsonl"
base.RESULT = base.EVALUATION / "results" / "mentalbert-predictions-test3.json"
base.WORK = HERE / "work"
base.STATE = base.WORK / "state.json"

GAD7, PHQ = LEXICON_RE["GAD-7"], LEXICON_RE["PHQ-9 items 1 to 8"]
ITEM9 = LEXICON_RE["PHQ-9 item 9"]

# The lists each class's replacements must use (each prompt gives them as plain words).
REQUIRED = {
    "anxiety": [GAD7],
    "depression": [PHQ],
    "suicidal": [PHQ, ITEM9],
    "normal": [GAD7, PHQ],
}


def plain(text):
    return text.replace("’", "'")  # curly apostrophes, so "can’t" matches "can't"


def apply_swaps(entry, swaps):
    """Test 2's checks (count, exact match, overlap, length, banned words), then the lexicon rules:
    every replacement uses its class's list; Suicidal entries have at least one item 9 replacement;
    no other class's replacement has item 9 wording. Test 2's rule that kept Suicidal swaps away
    from thoughts of death does not apply here: re-saying them in item 9 wording is the point."""
    cls = entry["label"]
    text = entry["text"]
    problems = []
    wanted = base.SWAPS[entry["style"]]
    if len(swaps) != wanted:
        problems.append(f"{len(swaps)} swaps instead of {wanted}")

    spans = []
    for s in swaps:
        original, replacement = s["original"], s["replacement"]
        found = text.count(original) if original else 0
        if found != 1:
            problems.append(f"original found {found} times: {original[:50]!r}")
            continue
        if replacement.strip() == original.strip():
            problems.append(f"replacement is the same as its original: {original[:50]!r}")
        if not any(lst.search(plain(replacement)) for lst in REQUIRED[cls]):
            problems.append(f"replacement has no lexicon term: {replacement[:50]!r}")
        if cls != "suicidal" and ITEM9.search(plain(replacement)):
            problems.append(f"replacement mentions death: {replacement[:50]!r}")
        start = text.index(original)
        spans.append((start, start + len(original), replacement))

    if cls == "suicidal" and not any(ITEM9.search(plain(s["replacement"])) for s in swaps):
        problems.append("no replacement uses item 9 wording")

    spans.sort()
    for (_, end, _), (start, _, _) in zip(spans, spans[1:]):
        if start < end:
            problems.append("two originals overlap")

    edited = text
    for start, end, replacement in reversed(spans):
        edited = edited[:start] + replacement + edited[end:]

    before, after = base.word_count(text), base.word_count(edited)
    if abs(after - before) > base.LENGTH_LIMIT * before:
        problems.append(f"length changed from {before} to {after} words")
    banned = sorted({m.group(0).lower() for m in base.BANNED.finditer(edited)})
    if banned:
        problems.append("banned words: " + ", ".join(banned))
    return edited, problems


base.apply_swaps = apply_swaps

if __name__ == "__main__":
    base.main()
