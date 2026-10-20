"""Generate the RQ1 synthetic journal dataset in batches, then review it blind in a spreadsheet.

This follows Figure 3.32 of the proposal (Section 3.7.2), in rounds:
  1. A plan picks each class's 25 matrix combinations (every stressor exactly 5 times) and one
     event per entry, from a recorded random seed. It is made once and never reshuffled.
  2. submit: one batch request per entry that still needs one. Each request is independent and
     produces one entry, so entries cannot copy one another.
  3. collect: once the batch has finished, write a blind review sheet (Excel) for its entries:
     entry text only, shuffled, under anonymous item numbers.
  4. You label each entry with the class you think it is, and flag any other problem.
  5. apply: an entry passes when your label matches its intended class and you flagged nothing.
     Rejects go back into the next submit with the same combination and event, until every
     class has 25.

Commands, run from the classifier folder with the venv active:
  python evaluation/generation/generate.py check     free: count the system prompt's tokens
  python evaluation/generation/generate.py submit    send a batch for every entry that needs one
  python evaluation/generation/generate.py collect   fetch finished batches, write blind sheets
  python evaluation/generation/generate.py apply     read your labels from the blind sheets
  python evaluation/generation/generate.py status    where every entry stands, and the cost so far
  python evaluation/generation/generate.py reopen    set aside decisions not made blind by you,
                                                     and write a blind sheet to review them again
  python evaluation/generation/generate.py freeze    write the finished dataset to dataset/dataset.jsonl
Add --pilot to any command to work on the pilot (2 entries per class), kept apart from the dataset.

Working files (the plan, state.json, the review sheets and the pilot) live in generation/work/.
"""

import argparse
import hashlib
import json
import random
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import anthropic
from anthropic.types.message_create_params import MessageCreateParamsNonStreaming
from anthropic.types.messages.batch_create_params import Request
from dotenv import load_dotenv
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font
from openpyxl.worksheet.datavalidation import DataValidation
from transformers import AutoTokenizer

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from second_rater import DESCRIPTIONS  # noqa: E402  the same label wording the second rater sees

# Settings. Change them here, never in the middle of a run: the plan and every saved entry
# record them, so a mid-run change would make the dataset inconsistent.
MODEL = "claude-sonnet-5-5"
EFFORT = "high"
SEED = 20261016
PER_STRESSOR = 5
PILOT_PER_CLASS = 2
CLASSES = ["normal", "anxiety", "depression", "suicidal"]
PILOT_ORDER = ["suicidal", "depression", "anxiety", "normal"]
FLAG_AFTER_REJECTS = 3

# Sonnet 5.5 prices in US dollars per million tokens. The Batch API charges half of these.
PRICE_INPUT, PRICE_OUTPUT, PRICE_CACHE_WRITE, PRICE_CACHE_READ = 2.00, 10.00, 2.50, 0.10
BATCH_DISCOUNT = 0.5

# MentalBERT reads at most 128 tokens, two of which are its own [CLS] and [SEP] markers.
WINDOW_TOKENS = 126

# Words the system prompt forbids. Saved with each entry for the record; kept off the blind
# sheet, since a warning would hint at the class.
BANNED = re.compile(
    r"\b(stress\w*|anxi\w*|panic attacks?|depress\w*|suicid\w*|mental health|therap\w*)\b",
    re.IGNORECASE,
)

# The other two checks from Section 3.7.2, besides matching the class.
ISSUES = ["none", "not plausible", "keyword-trivial", "other"]

CLASSIFIER = HERE.parent.parent
WORK = HERE / "work"                                       # the plan, state and review sheets
FINAL = HERE.parent / "dataset" / "dataset.jsonl"          # the frozen dataset
MODEL_DIR = CLASSIFIER / "models" / "mental-health-bert-finetuned"


# Small helpers ---------------------------------------------------------------------------

def read(path):
    return path.read_text(encoding="utf-8")


def load_json(path, default):
    return json.loads(read(path)) if path.exists() else default


def save_json(path, data):
    """Write to a temporary file, then swap it in, so a crash never leaves a half-written file."""
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    tmp.replace(path)


def fingerprint(text):
    """A short hash, saved with each entry, so a later edit to a prompt or the matrix shows."""
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:12]


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def show(path):
    return path.relative_to(CLASSIFIER)


# The plan --------------------------------------------------------------------------------

def build_plan(matrix):
    """Pick each class's 25 combinations and events, balanced by stressor, from the seed."""
    rng = random.Random(SEED)
    plan = []
    for cls in CLASSES:
        allowed = matrix["event_rules"][cls]
        items = []
        for stressor_key, stressor in matrix["stressors"].items():
            pairs = [(p, s) for p in matrix["personas"] for s in matrix["styles"]]
            for persona, style in rng.sample(pairs, PER_STRESSOR):
                event = rng.choice([e for e in stressor["events"] if e["valence"] in allowed])
                items.append({
                    "class": cls,
                    "stressor": stressor_key,
                    "persona": persona,
                    "style": style,
                    "event": event["text"],
                    "valence": event["valence"],
                })
        rng.shuffle(items)
        for i, item in enumerate(items, start=1):
            item["id"] = f"{cls}-{i:02d}"
        plan.extend(items)
    return plan


def load_or_build_plan(matrix_text):
    """The plan is made once and saved, so later rounds never reshuffle it."""
    path = WORK / "plan.json"
    if path.exists():
        saved = json.loads(read(path))
        if (saved["seed"], saved["model"], saved["matrix"]) != (SEED, MODEL, fingerprint(matrix_text)):
            sys.exit("plan.json was made from a different seed, model or matrix. "
                     "Delete it to start again (only before the real run has begun).")
        return saved["items"]
    plan = build_plan(json.loads(matrix_text))
    save_json(path, {"seed": SEED, "model": MODEL, "matrix": fingerprint(matrix_text),
                     "made": now(), "items": plan})
    print(f"Saved a new plan of {len(plan)} entries to {show(path)}")
    return plan


def targets(plan, pilot):
    """The entries this run is working towards: the whole plan, or the pilot's few."""
    if not pilot:
        return plan
    return [i for cls in PILOT_ORDER for i in [p for p in plan if p["class"] == cls][:PILOT_PER_CLASS]]


# Where each entry stands -----------------------------------------------------------------

def in_flight(state):
    """Entry ids in batches that have been sent but not yet collected."""
    return {cid.rsplit("-a", 1)[0] for b in state["batches"] if not b["collected"] for cid in b["custom_ids"]}


def standing(item_id, state, flying):
    gens = [g for g in state["generations"] if g["id"] == item_id]
    if any(g["decision"] == "pass" for g in gens):
        return "passed"
    if item_id in flying:
        return "in flight"
    if any(g["outcome"] == "ok" and g["decision"] is None for g in gens):
        return "awaiting review"
    return "to generate"


def rejects(item_id, state):
    return sum(1 for g in state["generations"] if g["id"] == item_id and g["decision"] == "reject")


def rebuild_entries(state, folder):
    """entries.jsonl always holds exactly the passed entries, rebuilt from the record."""
    passed = sorted((g for g in state["generations"] if g["decision"] == "pass"), key=lambda g: g["id"])
    path = folder / "entries.jsonl"
    with path.open("w", encoding="utf-8") as f:
        for g in passed:
            f.write(json.dumps(g, ensure_ascii=False) + "\n")
    return len(passed), path


# The prompt ------------------------------------------------------------------------------

def user_prompt(template, item, matrix):
    stressor = matrix["stressors"][item["stressor"]]
    persona = matrix["personas"][item["persona"]]
    style = matrix["styles"][item["style"]]
    return template.format(
        persona=persona["description"],
        stressor=stressor["label"],
        event=item["event"],
        style=style["description"],
        words=style["words"],
    )


def cost(usage):
    full = (
        usage["input_tokens"] * PRICE_INPUT
        + usage["output_tokens"] * PRICE_OUTPUT
        + (usage.get("cache_creation_input_tokens") or 0) * PRICE_CACHE_WRITE
        + (usage.get("cache_read_input_tokens") or 0) * PRICE_CACHE_READ
    ) / 1_000_000
    return full * BATCH_DISCOUNT


# The blind review sheet ------------------------------------------------------------------

def write_blind_sheet(state, folder):
    """A sheet of every entry awaiting review and not yet on a sheet: text only, shuffled."""
    on_sheet = set(state.setdefault("blind_items", {}).values())
    gens = [g for g in state["generations"]
            if g["outcome"] == "ok" and g["decision"] is None and g["custom_id"] not in on_sheet]
    if not gens:
        return None
    number = len(list(folder.glob("blind-review-*.xlsx"))) + 1
    random.Random(SEED + number).shuffle(gens)
    start = len(state["blind_items"]) + 1
    items = []
    for i, g in enumerate(gens, start=start):
        item = f"B{i:03d}"
        state["blind_items"][item] = g["custom_id"]
        items.append((item, g))

    wb = Workbook()
    guide = wb.active
    guide.title = "read me first"
    lines = [
        "Label each entry blind: choose the class you think it is, without looking anything up.",
        "",
        "For each entry on the 'entries' sheet:",
        "1. label: the single class that fits best.",
        "2. issue: 'none', unless it reads as implausible for a Malaysian university student's private "
        "journal ('not plausible'), its class could be guessed from one word ('keyword-trivial'), or "
        "something else is wrong ('other').",
        "3. note: why, for any issue, or for a label you were unsure of.",
        "",
        "An entry passes only when your label matches its intended class and the issue is 'none'.",
        "",
        "The four labels:",
        *[f"{c}: {d}" for c, d in DESCRIPTIONS.items()],
    ]
    for row, text in enumerate(lines, start=1):
        guide.cell(row=row, column=1, value=text).alignment = Alignment(wrap_text=True, vertical="top")
    guide["A1"].font = Font(bold=True)
    guide.column_dimensions["A"].width = 110

    ws = wb.create_sheet("entries")
    for col, (heading, width) in enumerate(
            [("item", 8), ("entry", 95), ("label", 13), ("issue", 16), ("note", 40)], start=1):
        ws.cell(row=1, column=col, value=heading).font = Font(bold=True)
        ws.column_dimensions["ABCDE"[col - 1]].width = width
    for row, (item, g) in enumerate(items, start=2):
        ws.cell(row=row, column=1, value=item).alignment = Alignment(vertical="top")
        ws.cell(row=row, column=2, value=g["text"]).alignment = Alignment(wrap_text=True, vertical="top")
        ws.cell(row=row, column=5).alignment = Alignment(wrap_text=True, vertical="top")
    last = len(items) + 1
    for options, column in ((CLASSES, "C"), (ISSUES, "D")):
        dropdown = DataValidation(type="list", formula1='"' + ",".join(options) + '"', allow_blank=True)
        ws.add_data_validation(dropdown)
        dropdown.add(f"{column}2:{column}{last}")
    ws.freeze_panes = "A2"

    path = folder / f"blind-review-{number}.xlsx"
    wb.save(path)
    return path, len(items)


# Commands --------------------------------------------------------------------------------

def check(client, system):
    try:
        tokens = client.messages.count_tokens(
            model=MODEL, system=system, messages=[{"role": "user", "content": "x"}]
        ).input_tokens
    except anthropic.APIStatusError as e:
        sys.exit(f"API error {e.status_code}: {e.message}")
    print(f"System prompt and a one-character message: {tokens} tokens.")
    print("Sonnet 5.5 caches a prefix of 512 tokens or more, so the system prompt "
          + ("will" if tokens >= 512 else "will not") + " be cached.")


def submit(client, plan, state, matrix, system, templates):
    flying = in_flight(state)
    todo = [i for i in plan if standing(i["id"], state, flying) == "to generate"]
    if not todo:
        print("Nothing to submit: every entry has passed, is in flight, or is awaiting review.")
        return
    requests, custom_ids = [], []
    for item in todo:
        attempt = sum(1 for g in state["generations"] if g["id"] == item["id"]) + 1
        custom_id = f"{item['id']}-a{attempt}"
        requests.append(Request(
            custom_id=custom_id,
            params=MessageCreateParamsNonStreaming(
                model=MODEL,
                max_tokens=16000,
                system=[{"type": "text", "text": system, "cache_control": {"type": "ephemeral"}}],
                output_config={"effort": EFFORT},
                messages=[{"role": "user", "content": user_prompt(templates[item["class"]], item, matrix)}],
            ),
        ))
        custom_ids.append(custom_id)
    try:
        batch = client.messages.batches.create(requests=requests)
    except anthropic.APIStatusError as e:
        sys.exit(f"API error {e.status_code}: {e.message}")
    except anthropic.APIConnectionError:
        sys.exit("Network error. Check the connection and submit again.")
    state["batches"].append({
        "id": batch.id,
        "round": len(state["batches"]) + 1,
        "custom_ids": custom_ids,
        "submitted": now(),
        "collected": False,
    })
    print(f"Submitted round {len(state['batches'])}: {len(requests)} entries, batch {batch.id}.")
    print("Most batches finish within an hour. Run collect to check.")


def collect(client, plan, state, folder, system, templates):
    if not (MODEL_DIR / "tokenizer.json").exists():
        sys.exit(f"The MentalBERT files are missing from {show(MODEL_DIR)}. "
                 "Download them again with the command in classifier/README.md, then collect again.")
    by_id = {i["id"]: i for i in plan}
    tokenizer = None
    for batch in [b for b in state["batches"] if not b["collected"]]:
        try:
            remote = client.messages.batches.retrieve(batch["id"])
        except anthropic.APIStatusError as e:
            sys.exit(f"API error {e.status_code}: {e.message}")
        if remote.processing_status != "ended":
            c = remote.request_counts
            print(f"Round {batch['round']} is still running: {c.processing} processing, "
                  f"{c.succeeded} done. Try collect again later.")
            continue

        tokenizer = tokenizer or AutoTokenizer.from_pretrained(MODEL_DIR)
        new = []
        for result in client.messages.batches.results(batch["id"]):
            item_id, attempt = result.custom_id.rsplit("-a", 1)
            gen = {
                **by_id[item_id],
                "attempt": int(attempt),
                "custom_id": result.custom_id,
                "batch": batch["id"],
                "round": batch["round"],
                "system_prompt": fingerprint(system),
                "class_prompt": fingerprint(templates[by_id[item_id]["class"]]),
                "seed": SEED,
                "collected": now(),
                "decision": None,
                "note": "",
            }
            if result.result.type != "succeeded":
                gen["outcome"] = result.result.type  # errored, canceled or expired
            else:
                msg = result.result.message
                gen.update({"model": msg.model, "usage": msg.usage.to_dict(), "stop_reason": msg.stop_reason})
                if msg.stop_reason != "end_turn":
                    gen["outcome"] = "refusal" if msg.stop_reason == "refusal" else "cut off"
                    gen["category"] = msg.stop_details.category if msg.stop_details else None
                else:
                    text = "".join(b.text for b in msg.content if b.type == "text").strip()
                    tokens = len(tokenizer(text, add_special_tokens=False)["input_ids"])
                    banned = sorted({m.group(0).lower() for m in BANNED.finditer(text)})
                    gen.update({
                        "outcome": "ok",
                        "text": text,
                        "words": len(text.split()),
                        "tokens": tokens,
                        "over_window": tokens > WINDOW_TOKENS,
                        "warnings": ", ".join(banned),
                    })
            state["generations"].append(gen)
            new.append(gen)
        batch["collected"] = True
        print(f"Round {batch['round']} collected: {len(new)} results.")
        for g in [g for g in new if g["outcome"] != "ok"]:
            print(f"  {g['custom_id']}: {g['outcome']}"
                  + (f" ({g['category']})" if g.get("category") else "") + ", will be regenerated on the next submit")

    written = write_blind_sheet(state, folder)
    if written:
        print(f"{written[1]} entries to review in {show(written[0])}.")


def apply(plan, state, folder):
    sheets = sorted(folder.glob("blind-review-*.xlsx"))
    if not sheets:
        print("No blind review sheets yet. Run collect first.")
        return
    gens = {g["custom_id"]: g for g in state["generations"]}
    items = state.get("blind_items", {})
    read_count = 0
    for sheet in sheets:
        try:
            ws = load_workbook(sheet)["entries"]
        except PermissionError:
            sys.exit(f"{show(sheet)} is open in Excel. Save and close it, then run apply again.")
        for item, _, label, issue, note in ws.iter_rows(min_row=2, max_col=5, values_only=True):
            if item is None or not label:
                continue
            label = label.strip().lower()
            issue = (issue or "none").strip().lower()
            if label not in CLASSES or issue not in ISSUES:
                print(f"  {sheet.name}: {item} has label '{label}' and issue '{issue}', not recognised, skipped")
                continue
            gen = gens[items[item]]
            matched = label == gen["class"]
            gen.update({
                "reviewer_label": label,
                "issue": issue,
                "note": note or "",
                "decision": "pass" if matched and issue == "none" else "reject",
            })
            read_count += 1

    passed, path = rebuild_entries(state, folder)
    print(f"{read_count} labels read from {len(sheets)} sheet(s). {passed} passed entries in {show(path)}.")
    labelled = [g for g in state["generations"] if g.get("reviewer_label")]
    if labelled:
        agree = sum(g["reviewer_label"] == g["class"] for g in labelled)
        print(f"Your blind labels matched the intended class for {agree} of {len(labelled)} entries.")
    for g in sorted((g for g in labelled if g["decision"] == "reject"), key=lambda g: g["id"]):
        why = []
        if g["reviewer_label"] != g["class"]:
            why.append(f"intended {g['class']}, you said {g['reviewer_label']}")
        if g["issue"] != "none":
            why.append(g["issue"])
        print(f"  reject {g['custom_id']}: {'; '.join(why)}" + (f". Note: {g['note']}" if g["note"] else ""))
    for item in plan:
        n = rejects(item["id"], state)
        if n >= FLAG_AFTER_REJECTS and standing(item["id"], state, in_flight(state)) != "passed":
            print(f"  {item['id']} has been rejected {n} times. Consider changing its event in plan.json.")


def reopen(state, folder):
    """Set aside every decision you did not make blind, then put those entries on a blind sheet."""
    reopened = 0
    for g in state["generations"]:
        if g["decision"] is not None and not g.get("reviewer_label"):
            g["set_aside"] = {"decision": g["decision"], "note": g["note"], "when": now(),
                              "why": "not made by Dylan's own blind review"}
            g["decision"], g["note"] = None, ""
            reopened += 1
    for old in folder.glob("review-round-*.xlsx"):
        old.rename(old.with_name(old.name.replace("review-round", "set-aside-review-round")))
    passed, _ = rebuild_entries(state, folder)
    print(f"{reopened} decisions set aside (kept in state.json under 'set_aside'). {passed} entries remain passed.")
    written = write_blind_sheet(state, folder)
    if written:
        print(f"{written[1]} entries to review in {show(written[0])}.")


def freeze(plan, state):
    """Write the finished dataset once. A frozen dataset is never changed, so the RQ1 results
    always describe exactly these entries."""
    flying = in_flight(state)
    unfinished = [i["id"] for i in plan if standing(i["id"], state, flying) != "passed"]
    if unfinished:
        sys.exit(f"Not finished: {len(unfinished)} entries have not passed review, for example {unfinished[0]}.")
    passed = {g["id"]: g for g in state["generations"] if g["decision"] == "pass"}
    fields = ["id", "label", "text", "words", "tokens", "over_window", "stressor", "persona",
              "style", "event", "valence", "attempt", "model", "system_prompt", "class_prompt", "seed"]
    rows = []
    for item in plan:
        g = passed[item["id"]]
        rows.append({f: (g["class"] if f == "label" else g[f]) for f in fields})
    text = "".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows)
    if FINAL.exists():
        if read(FINAL) == text:
            print(f"{show(FINAL)} is already frozen with these {len(rows)} entries. Nothing changed.")
            return
        sys.exit(f"{show(FINAL)} is frozen and differs from the current state. "
                 "Changing a frozen dataset needs a recorded decision; nothing was written.")
    FINAL.parent.mkdir(exist_ok=True)
    FINAL.write_text(text, encoding="utf-8")
    print(f"Froze {len(rows)} entries to {show(FINAL)}.")


def status(plan, state):
    flying = in_flight(state)
    counts = {cls: {} for cls in CLASSES}
    for item in plan:
        s = standing(item["id"], state, flying)
        counts[item["class"]][s] = counts[item["class"]].get(s, 0) + 1
    for cls in CLASSES:
        if counts[cls]:
            row = ", ".join(f"{n} {s}" for s, n in sorted(counts[cls].items()))
            print(f"{cls:<11} {row}")
    gens = state["generations"]
    spent = sum(cost(g["usage"]) for g in gens if "usage" in g)
    rejected = sum(1 for g in gens if g["decision"] == "reject")
    print(f"\n{len(gens)} generated so far, {rejected} rejected in review, about ${spent:.2f} spent.")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["check", "submit", "collect", "apply", "status", "reopen", "freeze"])
    parser.add_argument("--pilot", action="store_true", help="work on the pilot, kept apart from the dataset")
    args = parser.parse_args()

    sys.stdout.reconfigure(encoding="utf-8")
    load_dotenv(CLASSIFIER / ".env")
    WORK.mkdir(exist_ok=True)
    folder = WORK / "pilot" if args.pilot else WORK
    folder.mkdir(exist_ok=True)

    matrix_text = read(HERE / "matrix.json")
    matrix = json.loads(matrix_text)
    system = read(HERE / "prompts" / "system.md")
    templates = {c: read(HERE / "prompts" / f"{c}.md") for c in CLASSES}
    plan = targets(load_or_build_plan(matrix_text), args.pilot)

    state_path = folder / "state.json"
    state = load_json(state_path, {"batches": [], "generations": []})

    if args.command in ("check", "submit", "collect"):
        client = anthropic.Anthropic()
        if args.command == "check":
            check(client, system)
        elif args.command == "submit":
            submit(client, plan, state, matrix, system, templates)
        else:
            collect(client, plan, state, folder, system, templates)
    elif args.command == "apply":
        apply(plan, state, folder)
    elif args.command == "reopen":
        reopen(state, folder)
    elif args.command == "freeze":
        if args.pilot:
            sys.exit("The pilot is never frozen into the dataset.")
        freeze(plan, state)
    else:
        status(plan, state)

    save_json(state_path, state)


if __name__ == "__main__":
    main()
