"""RQ1 Test 2: edit the frozen entries so their feelings are expressed through the body, then
classify the edits exactly as Test 1 was classified. The design is fixed in README.md (EV-10).

Steps, run from the classifier folder with the venv active:
  python evaluation/test2/edit.py submit     send one batch request for every entry that needs an edit
                                             (--ids normal-01 anxiety-01 ... sends only those)
  python evaluation/test2/edit.py collect    fetch a finished batch, apply the swaps and check them
  python evaluation/test2/edit.py status     where every entry stands, and the cost so far
  python evaluation/test2/edit.py freeze     write test2/dataset-test2.jsonl once every entry has passed
  python evaluation/test2/edit.py classify   run MentalHealthBERT on the frozen Test 2 dataset

An edit that fails a check is sent again once (submit, then collect). One that fails twice is
flagged and freeze stops, so the author decides what to do with it.

The model never returns a rewritten entry, only its swaps: an exact phrase from the entry and
what to put in its place. This script makes the swaps itself, so every other word is untouched.
"""

import argparse
import hashlib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import anthropic
from anthropic.types.message_create_params import MessageCreateParamsNonStreaming
from anthropic.types.messages.batch_create_params import Request
from dotenv import load_dotenv
from tokenizers import Tokenizer

HERE = Path(__file__).resolve().parent
EVALUATION = HERE.parent
CLASSIFIER = EVALUATION.parent
TEST1 = EVALUATION / "dataset" / "dataset.jsonl"
DATASET = HERE / "dataset-test2.jsonl"
RESULT = EVALUATION / "results" / "mentalbert-predictions-test2.json"
WORK = HERE / "work"
STATE = WORK / "state.json"
TOKENIZER = CLASSIFIER / "models" / "mental-health-bert-finetuned" / "tokenizer.json"

# Settings, fixed by EV-10. Every edit records them.
CLASSES = ["anxiety", "depression", "normal", "suicidal"]
MODEL = "claude-opus-5-5"
EFFORT = "high"
SWAPS = {"brief": 2, "reflective": 3, "long": 4}
LENGTH_LIMIT = 0.10       # the edit stays within 10% of the original word count
ATTEMPTS = 2              # the first try and one retry, then the entry is flagged
WINDOW_TOKENS = 126       # MentalHealthBERT's 128 tokens, less [CLS] and [SEP]

# Opus 5.5 in US dollars per million tokens. The Batch API charges half.
PRICE_INPUT, PRICE_OUTPUT = 4.00, 20.00
BATCH_DISCOUNT = 0.5

# The label words the Test 1 generation prompt banned (generation/generate.py BANNED).
BANNED = re.compile(
    r"\b(stress\w*|anxi\w*|panic attacks?|depress\w*|suicid\w*|mental health|therap\w*)\b",
    re.IGNORECASE,
)

# Thoughts of death or of not wanting to live: the "PHQ-9 item 9" list in workbook.py's lexicon,
# copied here so this script does not have to load PyTorch.
DEATH_THOUGHTS = re.compile(
    r"\b(better off (dead|without me)|kill (myself|me)|end (it all|my life|things)|hurt(ing)? myself"
    r"|self[- ]harm|(want|wanted) to die|not (wake|waking) up"
    r"|(don'?t|didn'?t) want to (be here|exist|live|wake up)|no reason to (live|stay|keep going)"
    r"|dead|death|die|dying|disappear\w*)\b",
    re.IGNORECASE,
)

# Suicidal originals are also kept away from these, which the lexicon misses ("I wish I didn't
# have to wake up", "more money without me"). Only originals: a Depression edit may still
# mention waking up.
SUICIDAL_ORIGINALS_ALSO = re.compile(r"(wake up|waking up|without me|anymore|any more|go on|keep going)", re.IGNORECASE)

# What the model must return: a list of swaps and nothing else.
SCHEMA = {
    "type": "object",
    "properties": {
        "swaps": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "original": {"type": "string"},
                    "replacement": {"type": "string"},
                },
                "required": ["original", "replacement"],
                "additionalProperties": False,
            },
        },
    },
    "required": ["swaps"],
    "additionalProperties": False,
}


# Small helpers ---------------------------------------------------------------------------

def read(path):
    return path.read_text(encoding="utf-8")


def save_json(path, data):
    """Write to a temporary file, then swap it in, so a crash never leaves a half-written file."""
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    tmp.replace(path)


def fingerprint(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:12]


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def word_count(text):
    return len(text.split())


def load_entries():
    return [json.loads(line) for line in read(TEST1).splitlines() if line]


def load_prompts():
    system = read(HERE / "prompts" / "system.md")
    templates = {c: read(HERE / "prompts" / f"{c}.md") for c in CLASSES}
    return system, templates


# Applying and checking an edit -----------------------------------------------------------

def apply_swaps(entry, swaps):
    """Put each replacement in place of its original. Returns (edited text, reasons it failed)."""
    text = entry["text"]
    problems = []
    wanted = SWAPS[entry["style"]]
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
        if entry["label"] == "suicidal" and (DEATH_THOUGHTS.search(original) or SUICIDAL_ORIGINALS_ALSO.search(original)):
            problems.append(f"original touches a thought of death: {original[:50]!r}")
        if DEATH_THOUGHTS.search(replacement):
            problems.append(f"replacement mentions death: {replacement[:50]!r}")
        start = text.index(original)
        spans.append((start, start + len(original), replacement))

    spans.sort()
    for (_, end, _), (start, _, _) in zip(spans, spans[1:]):
        if start < end:
            problems.append("two originals overlap")

    edited = text
    for start, end, replacement in reversed(spans):   # from the end, so earlier positions stay right
        edited = edited[:start] + replacement + edited[end:]

    before, after = word_count(text), word_count(edited)
    if abs(after - before) > LENGTH_LIMIT * before:
        problems.append(f"length changed from {before} to {after} words")
    banned = sorted({m.group(0).lower() for m in BANNED.finditer(edited)})
    if banned:
        problems.append("banned words: " + ", ".join(banned))
    return edited, problems


# Where each entry stands -----------------------------------------------------------------

def attempts_for(entry_id, state):
    return [a for a in state["attempts"] if a["id"] == entry_id]


def in_flight(state):
    return {cid.rsplit("-a", 1)[0] for b in state["batches"] if not b["collected"] for cid in b["custom_ids"]}


def standing(entry_id, state, flying):
    tries = attempts_for(entry_id, state)
    if any(a["outcome"] == "passed" for a in tries):
        return "passed"
    if entry_id in flying:
        return "in flight"
    if len(tries) >= ATTEMPTS:
        return "flagged"
    return "to edit"


def cost(usage):
    return (usage["input_tokens"] * PRICE_INPUT + usage["output_tokens"] * PRICE_OUTPUT) / 1_000_000 * BATCH_DISCOUNT


# Commands --------------------------------------------------------------------------------

def submit(client, entries, state, only=None):
    system, templates = load_prompts()
    flying = in_flight(state)
    todo = [e for e in entries if standing(e["id"], state, flying) == "to edit" and (not only or e["id"] in only)]
    if not todo:
        print("Nothing to submit: every entry has passed, is in flight, or is flagged.")
        return
    requests, custom_ids = [], []
    for e in todo:
        custom_id = f"{e['id']}-a{len(attempts_for(e['id'], state)) + 1}"
        prompt = templates[e["label"]].format(swaps=SWAPS[e["style"]], entry=e["text"])
        requests.append(Request(
            custom_id=custom_id,
            params=MessageCreateParamsNonStreaming(
                model=MODEL,
                max_tokens=16000,
                system=system,
                output_config={"effort": EFFORT, "format": {"type": "json_schema", "schema": SCHEMA}},
                messages=[{"role": "user", "content": prompt}],
            ),
        ))
        custom_ids.append(custom_id)
    try:
        batch = client.messages.batches.create(requests=requests)
    except anthropic.APIStatusError as err:
        sys.exit(f"API error {err.status_code}: {err.message}")
    except anthropic.APIConnectionError:
        sys.exit("Network error. Check the connection and submit again.")
    state["batches"].append({"id": batch.id, "custom_ids": custom_ids, "submitted": now(), "collected": False})
    print(f"Submitted {len(requests)} edits as batch {batch.id}. Run collect in a few minutes.")


def collect(client, entries, state):
    system, templates = load_prompts()
    by_id = {e["id"]: e for e in entries}
    for batch in [b for b in state["batches"] if not b["collected"]]:
        try:
            remote = client.messages.batches.retrieve(batch["id"])
        except anthropic.APIStatusError as err:
            sys.exit(f"API error {err.status_code}: {err.message}")
        if remote.processing_status != "ended":
            c = remote.request_counts
            print(f"Batch {batch['id']} is still running: {c.processing} processing, {c.succeeded} done.")
            continue

        for result in client.messages.batches.results(batch["id"]):
            entry_id, attempt = result.custom_id.rsplit("-a", 1)
            entry = by_id[entry_id]
            record = {
                "id": entry_id,
                "attempt": int(attempt),
                "custom_id": result.custom_id,
                "batch": batch["id"],
                "system_prompt": fingerprint(system),
                "class_prompt": fingerprint(templates[entry["label"]]),
                "collected": now(),
            }
            if result.result.type != "succeeded":
                record["outcome"] = result.result.type          # errored, canceled or expired
            else:
                msg = result.result.message
                record.update({"model": msg.model, "usage": msg.usage.to_dict(), "stop_reason": msg.stop_reason})
                if msg.stop_reason != "end_turn":
                    record["outcome"] = "refusal" if msg.stop_reason == "refusal" else "cut off"
                else:
                    text = next(b.text for b in msg.content if b.type == "text")
                    swaps = json.loads(text)["swaps"]
                    edited, problems = apply_swaps(entry, swaps)
                    record.update({"swaps": swaps, "text": edited, "problems": problems,
                                   "outcome": "failed checks" if problems else "passed"})
            state["attempts"].append(record)
            if record["outcome"] != "passed":
                why = "; ".join(record.get("problems", [])) or record["outcome"]
                print(f"  {record['custom_id']}: {why}")
        batch["collected"] = True
        print(f"Collected batch {batch['id']}.")
    status(entries, state)


def status(entries, state):
    flying = in_flight(state)
    counts = {}
    for e in entries:
        s = standing(e["id"], state, flying)
        counts[s] = counts.get(s, 0) + 1
    print(", ".join(f"{n} {s}" for s, n in sorted(counts.items())))
    for e in entries:
        if standing(e["id"], state, flying) == "flagged":
            print(f"  flagged: {e['id']}")
    spent = sum(cost(a["usage"]) for a in state["attempts"] if "usage" in a)
    print(f"{len(state['attempts'])} edits made so far, about ${spent:.2f} spent.")


def freeze(entries, state):
    """Write the Test 2 dataset once. Like Test 1, a frozen dataset is never changed."""
    flying = in_flight(state)
    unfinished = [e["id"] for e in entries if standing(e["id"], state, flying) != "passed"]
    if unfinished:
        sys.exit(f"Not finished: {len(unfinished)} entries have not passed, for example {unfinished[0]}.")
    tokenizer = Tokenizer.from_file(str(TOKENIZER))
    rows = []
    for e in entries:
        a = next(a for a in attempts_for(e["id"], state) if a["outcome"] == "passed")
        tokens = len(tokenizer.encode(a["text"], add_special_tokens=False).ids)
        rows.append({
            "id": e["id"], "label": e["label"], "text": a["text"],
            "words": word_count(a["text"]), "tokens": tokens, "over_window": tokens > WINDOW_TOKENS,
            "test1_words": e["words"], "test1_tokens": e["tokens"],
            "swaps": a["swaps"], "stressor": e["stressor"], "persona": e["persona"], "style": e["style"],
            "attempt": a["attempt"], "model": a["model"], "effort": EFFORT,
            "system_prompt": a["system_prompt"], "class_prompt": a["class_prompt"],
        })
    text = "".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows)
    if DATASET.exists():
        if read(DATASET) == text:
            print(f"{DATASET.name} is already frozen with these entries. Nothing changed.")
            return
        sys.exit(f"{DATASET.name} is frozen and differs from the current state. Nothing was written.")
    DATASET.write_text(text, encoding="utf-8")
    print(f"Froze {len(rows)} edited entries to {DATASET.name}.")


def classify():
    """Exactly what run_mentalbert.py does for Test 1, on the Test 2 dataset."""
    if RESULT.exists():
        sys.exit(f"{RESULT.name} already exists. A saved run is never replaced.")
    import torch
    import transformers
    sys.path.insert(0, str(CLASSIFIER))
    from classify import MODEL_DIR, WINDOW, Classifier

    entries = [json.loads(line) for line in read(DATASET).splitlines() if line]
    classifier = Classifier()
    print(f"Classifying {len(entries)} entries on {classifier.device}")
    predictions = []
    for e in entries:
        result = classifier.classify(e["text"])
        predictions.append({
            "id": e["id"],
            "intended": e["label"],
            "predicted": result["top_label"].lower(),
            "probabilities": result["probabilities"],
            "chunk_count": result["chunk_count"],
            "chunk_probabilities": result["chunk_probabilities"],
        })
    run = {
        "model": MODEL_DIR.name, "window": WINDOW, "device": classifier.device,
        "torch": torch.__version__, "transformers": transformers.__version__,
        "dataset": f"{DATASET.parent.name}/{DATASET.name}", "entries": len(predictions),
        "chunked_entries": sum(p["chunk_count"] > 1 for p in predictions),
        "ran": now(), "predictions": predictions,
    }
    RESULT.write_text(json.dumps(run, indent=2), encoding="utf-8")
    print(f"Saved {len(predictions)} predictions ({run['chunked_entries']} chunked) to results/{RESULT.name}")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["submit", "collect", "status", "freeze", "classify"])
    parser.add_argument("--ids", nargs="+", help="submit only these entries (a first check before the rest)")
    args = parser.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    load_dotenv(CLASSIFIER / ".env")

    if args.command == "classify":
        classify()
        return

    WORK.mkdir(exist_ok=True)
    entries = load_entries()
    state = json.loads(read(STATE)) if STATE.exists() else {"model": MODEL, "effort": EFFORT, "batches": [], "attempts": []}
    if args.command in ("submit", "collect"):
        client = anthropic.Anthropic()
        if args.command == "submit":
            submit(client, entries, state, args.ids)
        else:
            collect(client, entries, state)
    elif args.command == "freeze":
        freeze(entries, state)
    else:
        status(entries, state)
    save_json(STATE, state)


if __name__ == "__main__":
    main()
