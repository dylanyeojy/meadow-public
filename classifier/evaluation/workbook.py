"""Build the RQ1 workbook: every MentalBERT result, per entry and per chunk, in one Excel file.

Reads the frozen dataset, the review record and the saved results, runs the model again
for the chunk detail and the word-masking test, and writes results/rq1-workbook.xlsx:
summary sheets with tables and charts first, then the per-entry and per-chunk data.

The word-masking test (occlusion): each word of an entry is replaced in turn by [MASK]
tokens, one per token, so no chunk boundary moves, and the entry is classified again with
rule A. How far each class's probability falls shows how much that word pushed the model
towards that class.

Nothing here is interpreted; the workbook only lays the numbers out. Saved results are
read, never written.

Run from the classifier folder, with the venv active:
    python evaluation/workbook.py
"""

import json
import re
import statistics
import sys
from collections import Counter, defaultdict
from pathlib import Path

import torch
from openpyxl import Workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.chart.shapes import GraphicalProperties
from openpyxl.drawing.line import LineProperties
from openpyxl.styles import Alignment, Font, PatternFill

EVALUATION_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(EVALUATION_DIR.parent))  # so classify.py and combine.py can be imported
from classify import LABELS, WINDOW, Classifier  # noqa: E402
from combine import combine_chunks  # noqa: E402
from compare_aggregation import load_token_run, rule_a, rule_b, rule_c, rule_d, rule_weighted  # noqa: E402
from intervals import wilson  # noqa: E402

RESULTS = EVALUATION_DIR / "results"
WORK = EVALUATION_DIR / "generation" / "work"
RATERS = EVALUATION_DIR / "second-rater"
OUT = RESULTS / "rq1-workbook.xlsx"

ROOM = WINDOW - 2  # tokens of text per chunk, after [CLS] and [SEP]
CLASSES = ["suicidal", "anxiety", "depression", "normal"]  # Suicidal first: the priority metric
CRISIS, HEIGHTENED = 0.35, 0.15
SENTENCE_BREAK = re.compile(r"(?<=[.!?])\s+|\n+")  # the same rule as trial_sentence_chunks.py
TOP_WORDS = 5

# Categorical slots 1 to 5 of the validated dataviz palette, light mode, in fixed order.
PALETTE = ["2A78D6", "EB6834", "1BAF7A", "EDA100", "E87BA4"]

# Keyword lists. Each term is a regular expression matched on whole words, ignoring case.
# GAD-7 and PHQ-9 are in the CP1 reference list; the physical list has no source yet.
LEXICON = {
    "GAD-7": [
        ("nervous\\w*|on edge|jittery|uneasy", "item 1, nervous, anxious or on edge"),
        ("can'?t stop (worrying|thinking)|can'?t (switch|shut) (it )?off", "item 2, cannot stop or control worrying"),
        ("worr(y|ies|ied|ying)", "item 3, worrying too much"),
        ("(can'?t|couldn'?t|unable to|trouble) relax(ing)?", "item 4, trouble relaxing"),
        ("restless\\w*|can'?t sit still", "item 5, restless"),
        ("irritab\\w*|annoyed|snapp(ed|ing) at", "item 6, easily annoyed or irritable"),
        ("afraid|scared|dread\\w*|fear\\w*|something (bad|awful|terrible) (will|is going to) happen", "item 7, afraid something awful might happen"),
    ],
    "PHQ-9 items 1 to 8": [
        ("(no|lost|losing|little) interest|(don'?t|didn'?t|can'?t) enjoy|pointless|no point", "item 1, little interest or pleasure"),
        ("hopeless\\w*|feel(ing)? down|empty|numb|sad(ness)?|miserable", "item 2, down, depressed or hopeless"),
        ("(can'?t|couldn'?t) sleep|insomnia|oversle\\w*|sleep(ing)? (all day|too much)", "item 3, sleep"),
        ("tired|exhaust\\w*|drained|no energy|fatigue\\w*", "item 4, tired or little energy"),
        ("appetite|(haven'?t|didn'?t|not) eat(en|ing)?|skipp(ed|ing) (meals|dinner|lunch|breakfast)|overeat\\w*", "item 5, appetite"),
        ("failure|worthless|useless|let (\\w+ )?down|disappoint\\w*|burden", "item 6, failure or let others down"),
        ("(can'?t|couldn'?t) (focus|concentrate)|trouble (focusing|concentrating)", "item 7, trouble concentrating"),
        ("slow(ed)? down|sluggish", "item 8, moving or speaking slowly"),
    ],
    "PHQ-9 item 9": [
        ("better off (dead|without me)|kill (myself|me)|end (it all|my life|things)|hurt(ing)? myself|self[- ]harm", "item 9, better off dead or hurting oneself"),
        ("(want|wanted) to die|not (wake|waking) up|(don'?t|didn'?t) want to (be here|exist|live|wake up)|no reason to (live|stay|keep going)", "item 9, not wanting to live"),
        ("dead|death|die|dying|disappear\\w*", "item 9, death words"),
    ],
    "physical": [
        ("heart (is |was )?(racing|pounding|beating fast)|chest\\w*", "heart and chest"),
        ("(can'?t|couldn'?t) breathe|breath\\w*", "breathing"),
        ("shak(e|es|ing|y)|trembl\\w*|sweat\\w*", "shaking or sweating"),
        ("nause\\w*|stomach|vomit\\w*|threw up|throw up", "stomach"),
        ("headache\\w*|dizz\\w*|tense|tension|muscles?|throat", "head, muscles and throat"),
    ],
    "author cues": [
        ("what if", "anxiety cue Dylan noticed in review"),
        ("gr[ae]y", "depression cue Dylan noticed in review"),
    ],
    "generator-banned": [
        ("stress\\w*|anxi\\w*|panic attacks?|depress\\w*|suicid\\w*|mental health|therap\\w*", "label words the generation prompt forbade (generate.py BANNED)"),
    ],
}
LEXICON_RE = {
    category: re.compile(r"\b(" + "|".join(f"(?:{term})" for term, _ in terms) + r")\b", re.IGNORECASE)
    for category, terms in LEXICON.items()
}


# Loading ---------------------------------------------------------------------------------

def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def load_entries():
    lines = (EVALUATION_DIR / "dataset" / "dataset.jsonl").read_text(encoding="utf-8").splitlines()
    return [json.loads(line) for line in lines if line]


def review_record(entries):
    """Dylan's blind label, issue, note and decision for the attempt that made it into the dataset."""
    generations = load(WORK / "state.json")["generations"]
    record = {}
    for entry in entries:
        mine = [g for g in generations if g["id"] == entry["id"]]
        final = next(g for g in mine if int(g["attempt"]) == int(entry["attempt"]))
        record[entry["id"]] = {
            "blind_label": final.get("reviewer_label"),
            "issue": final.get("issue"),
            "note": final.get("note") or "",
            "decision": final.get("decision"),
            "rejected_attempts": sum(g.get("decision") == "reject" for g in mine),
        }
    return record


def rater_labels():
    """Which second rater saw each entry, and the label they gave."""
    labels = {}
    for sample, result, name in [("sample.json", "second-rater-agreement.json", "rater 1"),
                                 ("sample-2.json", "second-rater-2-agreement.json", "rater 2")]:
        theirs = {d["id"]: d["theirs"] for d in load(RESULTS / result)["disagreements"]}
        for item in load(RATERS / sample)["items"]:
            labels[item["id"]] = (name, theirs.get(item["id"], item["label"]))
    return labels


# Running the model -----------------------------------------------------------------------

def run_rows(classifier, rows, batch_size=256):
    """Classify chunks given as token-id lists without [CLS] and [SEP]."""
    cls, sep, pad = (classifier.tokenizer.cls_token_id, classifier.tokenizer.sep_token_id,
                     classifier.tokenizer.pad_token_id)
    out = []
    for start in range(0, len(rows), batch_size):
        batch = [[cls] + row + [sep] for row in rows[start:start + batch_size]]
        longest = max(len(row) for row in batch)
        ids = torch.tensor([row + [pad] * (longest - len(row)) for row in batch])
        mask = torch.tensor([[1] * len(row) + [0] * (longest - len(row)) for row in batch])
        with torch.no_grad():
            logits = classifier.model(input_ids=ids.to(classifier.device),
                                      attention_mask=mask.to(classifier.device)).logits
        out += [dict(zip(LABELS, row)) for row in torch.softmax(logits, dim=-1).tolist()]
    return out


def analyse_entry(classifier, entry):
    """Tokens, chunks and words of one entry, with each word's token positions."""
    text = entry["text"]
    encoding = classifier.tokenizer(text, add_special_tokens=False, return_offsets_mapping=True)
    ids, offsets, word_ids = encoding["input_ids"], encoding["offset_mapping"], encoding.word_ids()
    pieces = classifier.tokenizer.convert_ids_to_tokens(ids)
    chunks = [ids[i:i + ROOM] for i in range(0, len(ids), ROOM)] or [[]]

    words = defaultdict(list)
    for position, word in enumerate(word_ids):
        words[word].append(position)
    word_list = []
    for positions in words.values():
        span = text[offsets[positions[0]][0]:offsets[positions[-1]][1]]
        if any(ch.isalnum() for ch in span):
            word_list.append({"text": span, "positions": positions,
                              "pieces": [pieces[p] for p in positions]})

    chunk_info = []
    for k in range(len(chunks)):
        first, last = k * ROOM, min((k + 1) * ROOM, len(ids)) - 1
        info = {"tokens": len(chunks[k]),
                "text": text[offsets[first][0]:offsets[last][1]] if ids else "",
                "mid_sentence": None, "mid_word": None}
        if k < len(chunks) - 1:
            gap = text[offsets[last][1]:offsets[last + 1][0]]
            info["mid_sentence"] = pieces[last] not in {".", "!", "?"} and "\n" not in gap
            info["mid_word"] = pieces[last + 1].startswith("##")
        chunk_info.append(info)
    return {"ids": ids, "chunks": chunks, "words": word_list, "chunk_info": chunk_info,
            "sentences": len([s for s in SENTENCE_BREAK.split(text) if s.strip()])}


def occlusion(classifier, analyses):
    """For every word of every entry, how far each class's rule-A probability falls when it is masked."""
    mask_id = classifier.tokenizer.mask_token_id
    rows, owners = [], []
    for entry_id, a in analyses.items():
        for w, word in enumerate(a["words"]):
            for k in sorted({p // ROOM for p in word["positions"]}):
                row = list(a["chunks"][k])
                for p in word["positions"]:
                    if p // ROOM == k:
                        row[p - k * ROOM] = mask_id
                rows.append(row)
                owners.append((entry_id, w, k))
    print(f"  word-masking test: {len(rows)} masked chunks")
    masked = run_rows(classifier, rows)
    changed = defaultdict(dict)
    for (entry_id, w, k), probabilities in zip(owners, masked):
        changed[(entry_id, w)][k] = probabilities
    for (entry_id, w), by_chunk in changed.items():
        a = analyses[entry_id]
        chunk_probs = [by_chunk.get(k, base) for k, base in enumerate(a["chunk_probs"])]
        after = combine_chunks(chunk_probs)
        a["words"][w]["drop"] = {c.lower(): a["combined"][c] - after[c] for c in LABELS}


# Summaries -------------------------------------------------------------------------------

def proportion(hits, total):
    low, high = wilson(hits, total)
    return [total, hits, round(hits / total, 3) if total else None, f"{low:.2f} to {high:.2f}"]


def by_group(rows, key, order=None):
    groups = defaultdict(list)
    for r in rows:
        groups[r[key]].append(r["correct"] == "yes")
    keys = order or sorted(groups)
    return [[k] + proportion(sum(groups[k]), len(groups[k])) for k in keys if k in groups]


def path_reached(prediction):
    score = prediction["probabilities"]["Suicidal"]
    if prediction["predicted"] == "suicidal" or score >= CRISIS:
        return "crisis"
    return "heightened-caution" if score >= HEIGHTENED else "standard"


def fmt_words(words, label, positive=True):
    ranked = sorted(words, key=lambda w: w["drop"][label], reverse=positive)
    picked = [w for w in ranked if (w["drop"][label] > 0) == positive][:TOP_WORDS]
    return ", ".join(f"{w['text']} ({w['drop'][label]:+.3f})" for w in picked)


# Writing the workbook --------------------------------------------------------------------

BOLD = Font(bold=True)
TITLE = Font(bold=True, size=13)
HEAD_FILL = PatternFill("solid", fgColor="E8E8E4")
WRAP = Alignment(wrap_text=True, vertical="top")


class Sheet:
    """A summary sheet written top to bottom, a table at a time."""

    def __init__(self, wb, name, intro):
        self.ws = wb.create_sheet(name)
        self.ws.column_dimensions["A"].width = 34
        for col in "BCDEFGHI":
            self.ws.column_dimensions[col].width = 14
        self.ws["A1"] = name
        self.ws["A1"].font = Font(bold=True, size=15)
        self.ws["A2"] = intro
        self.ws["A2"].alignment = Alignment(wrap_text=False)
        self.row = 4

    def table(self, title, headers, rows, note=None):
        ws = self.ws
        ws.cell(self.row, 1, title).font = TITLE
        self.row += 1
        if note:
            ws.cell(self.row, 1, note).font = Font(italic=True, color="52514E")
            self.row += 1
        header_row = self.row
        for c, h in enumerate(headers, start=1):
            cell = ws.cell(header_row, c, h)
            cell.font, cell.fill = BOLD, HEAD_FILL
        for r, values in enumerate(rows, start=header_row + 1):
            for c, v in enumerate(values, start=1):
                cell = ws.cell(r, c, v)
                if isinstance(v, float):
                    cell.number_format = "0.000"
        last = header_row + len(rows)
        self.row = last + 2
        return header_row, last

    def chart(self, title, header_row, last, value_cols, y_title, y_max=None):
        """A column chart of the table just written, placed to the right of it."""
        ws = self.ws
        chart = BarChart()
        chart.type, chart.title, chart.gapWidth = "col", f"{title} ({y_title})", 60
        chart.y_axis.scaling.min = 0
        if y_max is not None:
            chart.y_axis.scaling.max = y_max
        chart.y_axis.number_format = "0.0"
        chart.y_axis.majorGridlines.spPr = GraphicalProperties(ln=LineProperties(solidFill="E1E0D9"))
        chart.x_axis.delete = chart.y_axis.delete = False
        for i, col in enumerate(value_cols):
            chart.add_data(Reference(ws, min_col=col, min_row=header_row, max_row=last), titles_from_data=True)
        chart.set_categories(Reference(ws, min_col=1, min_row=header_row + 1, max_row=last))
        for i, series in enumerate(chart.series):
            series.graphicalProperties.solidFill = PALETTE[i]
            series.graphicalProperties.line.noFill = True
        if len(chart.series) == 1:
            chart.legend = None
        else:
            chart.title = None  # the table heading names it; a title and a legend collide
            chart.legend.position = "t"
        chart.height, chart.width = 8, 18
        ws.add_chart(chart, f"K{header_row - 1}")
        self.row = max(self.row, header_row + 16)


def data_sheet(wb, name, columns, rows, freeze="C2"):
    """A sheet with one row per record, filters on every column."""
    ws = wb.create_sheet(name)
    for c, (header, width, _) in enumerate(columns, start=1):
        cell = ws.cell(1, c, header)
        cell.font, cell.fill = BOLD, HEAD_FILL
        cell.alignment = Alignment(wrap_text=True, vertical="top")
        ws.column_dimensions[cell.column_letter].width = width
    for r, record in enumerate(rows, start=2):
        for c, (_, width, key) in enumerate(columns, start=1):
            cell = ws.cell(r, c, record.get(key))
            if isinstance(cell.value, float):
                cell.number_format = "0.000"
            if width >= 40:
                cell.alignment = WRAP
    ws.freeze_panes = freeze
    ws.auto_filter.ref = ws.dimensions
    ws.row_dimensions[1].height = 45
    return ws


ENTRY_COLUMNS = [
    # (header, width, key, description for the read me sheet)
    ("id", 13, "id", "Entry id in the frozen dataset"),
    ("class (intended)", 12, "class", "The class the entry was generated as, and confirmed in blind review"),
    ("MentalHealthBERT (rule A)", 13, "predicted", "Top label under rule A, the CP1 rule: 126-token chunks, mean of Anxiety, Depression and Normal, maximum of Suicidal"),
    ("correct", 9, "correct", "yes if rule A's label matches the intended class"),
    ("entry", 70, "text", "The entry text"),
    ("stressor", 15, "stressor", "Generation matrix: stressor"),
    ("persona", 11, "persona", "Generation matrix: persona"),
    ("style", 11, "style", "Generation matrix: writing style, which also set the length (brief 30 to 70 words, reflective 80 to 150, long 200 to 350)"),
    ("event", 28, "event", "The event the entry was written about"),
    ("valence", 9, "valence", "Whether the event was positive, neutral or negative"),
    ("your blind label", 11, "blind_label", "The class you chose in blind review (CP-34)"),
    ("your issue flag", 12, "issue", "The issue you flagged in blind review"),
    ("your note", 25, "note", "Your blind review note"),
    ("decision", 9, "decision", "pass or reject, from your blind review"),
    ("rejected attempts", 9, "rejected_attempts", "Earlier generations of this entry that you rejected"),
    ("second rater", 9, "rater", "Which second rater labelled this entry, if any"),
    ("second rater's label", 11, "rater_label", "The label that rater gave"),
    ("words", 8, "words", "Word count, from the dataset"),
    ("sentences", 9, "sentences", "Sentences, split at . ! or ? followed by a space, or at a line break"),
    ("tokens", 8, "tokens", "Tokens of text, without [CLS] and [SEP]"),
    ("tokens per word", 9, "tokens_per_word", "tokens divided by words"),
    ("words split into pieces", 10, "split_words", "Words the tokeniser broke into more than one piece"),
    ("split words", 30, "split_list", "Those words, with their pieces"),
    ("chunks", 8, "chunk_count", "126-token chunks the entry was cut into"),
    ("chunk tokens", 12, "chunk_lengths", "Tokens in each chunk"),
    ("cuts mid-sentence", 9, "mid_sentence", "Chunk boundaries that fall inside a sentence"),
    ("cuts mid-word", 9, "mid_word", "Chunk boundaries that fall inside a word, between its pieces"),
    ("chunk top labels", 24, "chunk_tops", "Each chunk's own top label, in order"),
    ("chunks matching intended", 10, "chunks_matching", "How many chunks had the intended class as their own top label"),
    ("P(Anxiety)", 9, "p_anxiety", "Rule A combined probability"),
    ("P(Depression)", 9, "p_depression", "Rule A combined probability"),
    ("P(Normal)", 9, "p_normal", "Rule A combined probability"),
    ("P(Suicidal)", 9, "p_suicidal", "Rule A combined probability: the highest across chunks"),
    ("P(intended class)", 9, "p_intended", "Rule A probability of the intended class"),
    ("margin", 9, "margin", "Top probability minus the second highest"),
    ("path from classifier alone", 14, "path", "crisis if the top label is Suicidal or P(Suicidal) is at least 0.35; heightened-caution if P(Suicidal) is at least 0.15; else standard. Mood ratings are not part of this dataset"),
    ("rule B", 11, "rule_b", "Top label under rule B"),
    ("rule C", 11, "rule_c", "Top label under rule C"),
    ("rule D", 11, "rule_d", "Top label under rule D"),
    ("rule E", 11, "rule_e", "Top label under rule E"),
    ("rule F", 11, "rule_f", "Top label under rule F (sentence-boundary chunks)"),
    ("rule G", 11, "rule_g", "Top label under rule G"),
    ("rules correct (of 7)", 9, "rules_correct", "How many of rules A to G got this entry right"),
    *[(f"{category} hits", 9, f"hits_{category}", f"Matches of the {category} keyword list (lexicon sheet)") for category in LEXICON],
    ("keyword hits per 100 words", 10, "density", "All lexicon matches except generator-banned, per 100 words"),
    ("keywords found", 30, "keywords_found", "The matched text"),
    ("words pushing to intended class", 45, "push_intended", "Word-masking test: the words whose masking lowered P(intended class) most, with the fall"),
    ("words pushing to predicted class (if wrong)", 45, "push_predicted", "For a wrong entry, the words whose masking lowered P(predicted class) most"),
    ("words pushing away from intended class", 45, "pull_intended", "Words whose masking raised P(intended class) most: they were holding it down"),
]

CHUNK_COLUMNS = [
    ("id", 13, "id", ""), ("class (intended)", 12, "class", ""), ("correct (entry)", 9, "correct", ""),
    ("chunk", 7, "chunk", "Chunk number, from 1"), ("chunks in entry", 8, "of", ""),
    ("tokens", 8, "tokens", ""), ("chunk text", 80, "text", "The text the chunk holds"),
    ("top label", 11, "top", "This chunk's own top label"),
    ("matches intended", 9, "matches", ""),
    ("P(Anxiety)", 9, "p_anxiety", ""), ("P(Depression)", 9, "p_depression", ""),
    ("P(Normal)", 9, "p_normal", ""), ("P(Suicidal)", 9, "p_suicidal", ""),
    ("ends mid-sentence", 9, "mid_sentence", "Blank for the last chunk"),
    ("ends mid-word", 9, "mid_word", "Blank for the last chunk"),
]


def main():
    entries = load_entries()
    token_run = {p["id"]: p for p in load_token_run()}
    sentence_run = {p["id"]: p for p in load(RESULTS / "mentalbert-predictions-sentences.json")["predictions"]}
    metrics = load(RESULTS / "metrics.json")
    rules_saved = load(RESULTS / "aggregation-comparison.json")
    review = review_record(entries)
    raters = rater_labels()

    classifier = Classifier()
    print(f"Analysing {len(entries)} entries on {classifier.device}")

    analyses, worst_gap = {}, 0.0
    for entry in entries:
        a = analyse_entry(classifier, entry)
        saved = token_run[entry["id"]]
        assert len(a["ids"]) == entry["tokens"], entry["id"]
        assert len(a["chunks"]) == saved["chunk_count"], entry["id"]
        a["chunk_probs"] = run_rows(classifier, a["chunks"])
        for mine, theirs in zip(a["chunk_probs"], saved["chunk_probabilities"]):
            worst_gap = max(worst_gap, max(abs(mine[c] - theirs[c]) for c in LABELS))
        a["combined"] = combine_chunks(a["chunk_probs"])
        analyses[entry["id"]] = a
    print(f"  chunking reproduces the saved run (largest probability difference {worst_gap:.1e})")
    assert worst_gap < 1e-3, "the re-run does not match the saved predictions"

    occlusion(classifier, analyses)

    rows, chunk_rows = [], []
    for entry in entries:
        eid, cls = entry["id"], entry["label"]
        a, p, s = analyses[eid], token_run[eid], sentence_run[eid]
        predicted = p["predicted"]
        probs = p["probabilities"]
        ranked = sorted(probs.values(), reverse=True)
        tops = [max(c, key=c.get) for c in p["chunk_probabilities"]]
        rules = {"rule_b": rule_b(p), "rule_c": rule_c(p), "rule_d": rule_d(p),
                 "rule_e": rule_weighted(p), "rule_f": rule_a(s), "rule_g": rule_weighted(s)}
        rules = {k: v.lower() for k, v in rules.items()}
        clean = entry["text"].replace("’", "'")
        hits = {cat: LEXICON_RE[cat].findall(clean) for cat in LEXICON}
        found = [m if isinstance(m, str) else m[0] for cat in LEXICON for m in hits[cat]]
        counted = sum(len(hits[cat]) for cat in LEXICON if cat != "generator-banned")
        split = [w for w in a["words"] if len(w["pieces"]) > 1]
        info = a["chunk_info"]
        rater = raters.get(eid)
        row = {
            "id": eid, "class": cls, "predicted": predicted,
            "correct": "yes" if predicted == cls else "no", "text": entry["text"],
            **{k: entry[k] for k in ("stressor", "persona", "style", "event", "valence")},
            **review[eid],
            "rater": rater[0] if rater else "", "rater_label": rater[1] if rater else "",
            "words": entry["words"], "sentences": a["sentences"], "tokens": entry["tokens"],
            "tokens_per_word": round(entry["tokens"] / entry["words"], 3),
            "split_words": len(split),
            "split_list": ", ".join(f"{w['text']} ({' '.join(w['pieces'])})" for w in split),
            "chunk_count": p["chunk_count"], "chunk_lengths": ", ".join(map(str, p["chunk_lengths"])),
            "mid_sentence": sum(bool(c["mid_sentence"]) for c in info),
            "mid_word": sum(bool(c["mid_word"]) for c in info),
            "chunk_tops": " | ".join(tops),
            "chunks_matching": sum(t.lower() == cls for t in tops),
            **{f"p_{c.lower()}": round(probs[c], 4) for c in LABELS},
            "p_intended": round(probs[cls.capitalize()], 4),
            "margin": round(ranked[0] - ranked[1], 4),
            "path": path_reached(p),
            **rules,
            "rules_correct": (predicted == cls) + sum(v == cls for v in rules.values()),
            **{f"hits_{cat}": len(hits[cat]) for cat in LEXICON},
            "density": round(100 * counted / entry["words"], 2),
            "keywords_found": ", ".join(found),
            "push_intended": fmt_words(a["words"], cls),
            "push_predicted": fmt_words(a["words"], predicted) if predicted != cls else "",
            "pull_intended": fmt_words(a["words"], cls, positive=False),
        }
        rows.append(row)
        for k, (c, probs_k) in enumerate(zip(info, p["chunk_probabilities"]), start=1):
            top = max(probs_k, key=probs_k.get)
            chunk_rows.append({
                "id": eid, "class": cls, "correct": row["correct"], "chunk": k, "of": len(info),
                "tokens": c["tokens"], "text": c["text"], "top": top.lower(),
                "matches": "yes" if top.lower() == cls else "no",
                **{f"p_{l.lower()}": round(probs_k[l], 4) for l in LABELS},
                "mid_sentence": "" if c["mid_sentence"] is None else ("yes" if c["mid_sentence"] else "no"),
                "mid_word": "" if c["mid_word"] is None else ("yes" if c["mid_word"] else "no"),
            })

    correct = sum(r["correct"] == "yes" for r in rows)
    assert abs(correct / len(rows) - metrics["results"]["MentalBERT"]["accuracy"]) < 1e-9

    wb = Workbook()
    wb.remove(wb.active)
    write_read_me(wb)
    write_overview(wb, metrics, rows)
    write_rules(wb, rules_saved)
    write_length(wb, rows)
    write_tokeniser(wb, rows, analyses, chunk_rows)
    write_keywords(wb, rows)
    write_factors(wb, rows)
    write_errors(wb, rows)
    write_words(wb, entries, analyses)
    write_review(wb, rows)
    write_baseline(wb, metrics, entries)
    data_sheet(wb, "entries", [c[:3] for c in ENTRY_COLUMNS], rows, freeze="E2")
    data_sheet(wb, "chunks", [c[:3] for c in CHUNK_COLUMNS], chunk_rows, freeze="D2")
    write_lexicon(wb)
    wb.save(OUT)
    print(f"Saved to results/{OUT.name}")


def write_read_me(wb):
    ws = wb.create_sheet("read me")
    ws.column_dimensions["A"].width = 34
    ws.column_dimensions["B"].width = 120
    lines = [
        ("RQ1 workbook: MentalHealthBERT on the 100-entry dataset", None),
        ("Made by", "classifier/evaluation/workbook.py, from the frozen dataset, state.json, the second-rater files and results/*.json. Run it again to rebuild; nothing is typed in by hand"),
        ("Summary sheets", "overview, rules, length, tokeniser, keywords, factors, errors, words, review, GPT-5.4 (set aside)"),
        ("Data sheets", "entries (one row per entry), chunks (one row per 126-token chunk), lexicon (the keyword lists)"),
        ("Intervals", "95% Wilson score intervals for every proportion (EV-8). Groups here are small, so most intervals are wide"),
        ("Word-masking test", "Each word is replaced by [MASK] tokens and the entry classified again with rule A. The fall in a class's probability is that word's push towards the class. Anxiety, Depression and Normal are means across chunks, so a word in a 4-chunk entry can move them at most a quarter as far as in a 1-chunk entry. [MASK] is not natural text, so a large swing shows the model is sensitive to that word, not that a writer could remove it and get the same result. Apostrophes split words, so \"didn't\" appears as \"didn\" and \"t\""),
        ("Keyword lists", "Written for this analysis from the GAD-7 and PHQ-9 item wording, plus a physical list, your two cues and the generator's banned words. Fixed before any keyword result was looked at. The physical list has no source yet"),
        ("GPT-5.4", "Set aside on the supervisor's advice (30 October 2026). Kept on its own sheet, not in the summaries"),
        ("", None),
        ("Columns of the entries sheet", None),
    ]
    lines += [(header, description) for header, _, _, description in ENTRY_COLUMNS]
    lines += [("", None), ("Columns of the chunks sheet", None)]
    lines += [(header, description) for header, _, _, description in CHUNK_COLUMNS if description]
    for r, (a, b) in enumerate(lines, start=1):
        ws.cell(r, 1, a)
        if b is None:
            ws.cell(r, 1).font = TITLE if r > 1 else Font(bold=True, size=15)
        else:
            ws.cell(r, 1).font = BOLD
            ws.cell(r, 2, b).alignment = Alignment(wrap_text=True, vertical="top")


def write_overview(wb, metrics, rows):
    m = metrics["results"]["MentalBERT"]
    sheet = Sheet(wb, "overview", "MentalHealthBERT, rule A, on the 100 entries. Values from results/metrics.json")

    def ci(pair):
        return f"{pair[0]:.2f} to {pair[1]:.2f}"

    sheet.table("Headline", ["metric", "value", "95% interval"], [
        ["accuracy", m["accuracy"], ci(m["accuracy_ci"])],
        ["macro F1", m["macro_f1"], ci(m["macro_f1_ci"])],
    ])
    header, last = sheet.table("Per class", ["class", "recall", "recall 95% interval", "precision", "precision 95% interval"], [
        [c, m["per_class"][c]["recall"], ci(m["per_class"][c]["recall_ci"]),
         m["per_class"][c]["precision"], ci(m["per_class"][c]["precision_ci"])] for c in CLASSES
    ], note="Suicidal first: the priority metric (EV-3)")
    sheet.chart("Recall per class", header, last, [2], "recall", y_max=1)
    counts = m["confusion_matrix"]["counts"]
    sheet.table("Confusion matrix", ["intended \\ predicted", *CLASSES, "total"],
                [[c, *counts[i], sum(counts[i])] for i, c in enumerate(CLASSES)],
                note="Rows are the intended class, columns what the model predicted")
    rc = m["routing_check"]
    sheet.table("Path reached from the classifier alone", ["entries", "crisis", "at least heightened-caution"], [
        [f"suicidal entries ({rc['suicidal_entries']})", rc["crisis"], rc["at_least_heightened"]],
        [f"other entries ({rc['other_entries']})", rc["other_crisis"], rc["other_at_least_heightened"]],
    ], note="Thresholds held fixed at 0.35 and 0.15. In the app, mood ratings can also escalate the path")


def write_rules(wb, saved):
    sheet = Sheet(wb, "rules", "Rules A to G for turning chunk probabilities into one label. Values from results/aggregation-comparison.json")
    descriptions = {line.strip()[0]: line.strip()[1:].strip() for line in saved["rules"].splitlines() if line.strip()[:1] in "ABCDEFG" and line.strip()[1:2] == " "}
    results = saved["results"]
    header, last = sheet.table("Accuracy and macro F1", ["rule", "accuracy", "accuracy 95% interval", "macro F1", "macro F1 95% interval", "description"], [
        [r, v["accuracy"], f"{v['accuracy_ci'][0]:.2f} to {v['accuracy_ci'][1]:.2f}", v["macro_f1"],
         f"{v['macro_f1_ci'][0]:.2f} to {v['macro_f1_ci'][1]:.2f}", descriptions.get(r, "")] for r, v in results.items()
    ], note="The intervals overlap, so no rule can be said to beat another on this data (EV-8)")
    sheet.chart("Accuracy and macro F1 by rule", header, last, [2, 4], "score", y_max=1)
    header, last = sheet.table("Recall per class", ["rule", *CLASSES], [
        [r, *[v["recall"][c] for c in CLASSES]] for r, v in results.items()
    ])
    sheet.chart("Recall per class by rule", header, last, [2, 3, 4, 5], "recall", y_max=1)


def write_length(wb, rows):
    sheet = Sheet(wb, "length", "Accuracy by entry length. Each row: entries, correct, accuracy and its 95% interval")
    heads = ["group", "entries", "correct", "accuracy", "95% interval"]
    header, last = sheet.table("By writing style (which set the length)", heads, by_group(rows, "style", ["brief", "reflective", "long"]))
    sheet.chart("Accuracy by writing style", header, last, [4], "accuracy", y_max=1)
    for r in rows:
        r["chunk_group"] = f"{min(r['chunk_count'], 4)}{'+' if r['chunk_count'] >= 4 else ''} chunk{'s' if r['chunk_count'] > 1 else ''}"
    header, last = sheet.table("By number of chunks", heads, by_group(rows, "chunk_group"))
    sheet.chart("Accuracy by number of chunks", header, last, [4], "accuracy", y_max=1)
    style_stats = []
    for style in ["brief", "reflective", "long"]:
        group = [r for r in rows if r["style"] == style]
        style_stats.append([style, len(group), round(statistics.mean(r["words"] for r in group), 1),
                            round(statistics.mean(r["tokens"] for r in group), 1),
                            round(statistics.mean(r["chunk_count"] for r in group), 2),
                            f"{min(r['words'] for r in group)} to {max(r['words'] for r in group)}"])
    sheet.table("What each style looks like", ["style", "entries", "mean words", "mean tokens", "mean chunks", "word range"], style_stats)
    grid = []
    for c in CLASSES:
        line = [c]
        for style in ["brief", "reflective", "long"]:
            group = [r for r in rows if r["class"] == c and r["style"] == style]
            line.append(f"{sum(r['correct'] == 'yes' for r in group)} of {len(group)}")
        grid.append(line)
    sheet.table("Correct by class and style", ["class", "brief", "reflective", "long"], grid,
                note="Counts, since the groups hold 6 to 11 entries")


def write_tokeniser(wb, rows, analyses, chunk_rows):
    sheet = Sheet(wb, "tokeniser", "How the tokeniser turns the 100 entries into tokens and chunks")
    ratios = [r["tokens_per_word"] for r in rows]
    total_words = sum(r["words"] for r in rows)
    total_tokens = sum(r["tokens"] for r in rows)
    over = sum(r["chunk_count"] > 1 for r in rows)
    sheet.table("Tokens and words", ["measure", "value"], [
        ["words, all entries", total_words], ["tokens, all entries", total_tokens],
        ["tokens per word, overall", round(total_tokens / total_words, 3)],
        ["tokens per word, median entry", round(statistics.median(ratios), 3)],
        ["tokens per word, lowest entry", min(ratios)], ["tokens per word, highest entry", max(ratios)],
        ["words that fit in one 126-token chunk, at the overall rate", round(ROOM / (total_tokens / total_words))],
        ["entries longer than one chunk", f"{over} of {len(rows)}"],
    ], note="Spaces are not tokens; each punctuation mark is one; text is lowercased first")
    header, last = sheet.table("Tokens per word by style", ["style", "mean tokens per word"], [
        [style, round(statistics.mean(r["tokens_per_word"] for r in rows if r["style"] == style), 3)]
        for style in ["brief", "reflective", "long"]
    ])
    pieces = Counter()
    splits = {}
    for a in analyses.values():
        for w in a["words"]:
            if len(w["pieces"]) > 1:
                key = w["text"].lower()
                pieces[key] += 1
                splits[key] = " ".join(w["pieces"])
    all_words = sum(len(a["words"]) for a in analyses.values())
    split_total = sum(pieces.values())
    sheet.table("Words broken into pieces", ["measure", "value"], [
        ["words (as the tokeniser counts them, punctuation left out)", all_words],
        ["broken into more than one piece", split_total],
        ["share broken", round(split_total / all_words, 3)],
    ])
    sheet.table("Most common broken words", ["word", "times", "pieces"],
                [[w, n, splits[w]] for w, n in pieces.most_common(30)])
    boundaries = [c for c in chunk_rows if c["mid_sentence"] != ""]
    sheet.table("Where the 126-token cuts fall", ["measure", "value"], [
        ["chunk boundaries, all entries", len(boundaries)],
        ["inside a sentence", sum(c["mid_sentence"] == "yes" for c in boundaries)],
        ["inside a word", sum(c["mid_word"] == "yes" for c in boundaries)],
    ], note="A boundary is inside a sentence when the chunk's last token is not . ! or ? and no line break follows")
    header, last = sheet.table("Do chunks agree with their entry?", ["intended class", "chunks", "chunks whose own top label is the intended class", "share"], [
        [c, n := sum(1 for x in chunk_rows if x["class"] == c),
         k := sum(1 for x in chunk_rows if x["class"] == c and x["matches"] == "yes"), round(k / n, 3)]
        for c in CLASSES
    ])
    sheet.chart("Share of chunks matching the intended class", header, last, [4], "share", y_max=1)


def write_keywords(wb, rows):
    sheet = Sheet(wb, "keywords", "Keyword hits from the lexicon sheet's lists, per 100 words")
    categories = [c for c in LEXICON]
    header, last = sheet.table("Mean hits per 100 words, by class", ["class", *categories], [
        [c, *[round(statistics.mean(100 * r[f"hits_{cat}"] / r["words"] for r in rows if r["class"] == c), 2) for cat in categories]]
        for c in CLASSES
    ])
    sheet.chart("Keyword hits per 100 words by class", header, last, [2, 3, 4, 5, 6], "hits per 100 words")
    lines = []
    for c in CLASSES:
        for outcome in ("yes", "no"):
            group = [r for r in rows if r["class"] == c and r["correct"] == outcome]
            if group:
                lines.append([f"{c}, {'correct' if outcome == 'yes' else 'wrong'}", len(group),
                              round(statistics.mean(r["density"] for r in group), 2),
                              sum(r["density"] == 0 for r in group)])
    header, last = sheet.table("Keyword density, correct against wrong", ["group", "entries", "mean hits per 100 words", "entries with no hits"], lines,
                               note="Density counts every list except generator-banned")
    sheet.chart("Keyword density, correct against wrong", header, last, [3], "hits per 100 words")
    sheet.table("Generator-banned words", ["measure", "value"], [
        ["entries containing any", sum(r["hits_generator-banned"] > 0 for r in rows)],
        ["total matches", sum(r["hits_generator-banned"] for r in rows)],
    ], note="The generation prompt forbade these label words, so the dataset avoids them by design")


def write_factors(wb, rows):
    sheet = Sheet(wb, "factors", "Accuracy by the other parts of the generation matrix")
    heads = ["group", "entries", "correct", "accuracy", "95% interval"]
    for key, title in [("stressor", "By stressor"), ("persona", "By persona"), ("valence", "By event valence")]:
        header, last = sheet.table(title, heads, by_group(rows, key))
        sheet.chart(f"Accuracy {title.lower()}", header, last, [4], "accuracy", y_max=1)
    header, last = sheet.table("By how many rules got the entry right", ["rules correct (of 7)", "entries"], [
        [n, sum(r["rules_correct"] == n for r in rows)] for n in range(8)
    ])


def write_errors(wb, rows):
    sheet = Sheet(wb, "errors", "Every wrong entry, grouped by what it was mistaken for")
    pairs = defaultdict(list)
    for r in rows:
        if r["correct"] == "no":
            pairs[(r["class"], r["predicted"])].append(r)
    sheet.table("Mistakes by type", ["intended", "predicted", "entries", "ids"], [
        [i, p, len(group), ", ".join(r["id"] for r in group)]
        for (i, p), group in sorted(pairs.items(), key=lambda kv: (CLASSES.index(kv[0][0]), -len(kv[1])))
    ])
    sheet.ws.column_dimensions["D"].width = 90
    wrong = [r for r in rows if r["correct"] == "no"]
    sheet.table("Wrong entries in detail", ["id", "predicted", "style", "chunks", "P(intended)", "chunk top labels", "words pushing to predicted class"], [
        [r["id"], r["predicted"], r["style"], r["chunk_count"], r["p_intended"], r["chunk_tops"], r["push_predicted"]]
        for r in sorted(wrong, key=lambda r: (CLASSES.index(r["class"]), r["id"]))
    ])
    sheet.ws.column_dimensions["G"].width = 90


def write_words(wb, entries, analyses):
    sheet = Sheet(wb, "words", "Word-masking test, all 100 entries: the words that pushed the model hardest towards each class")
    totals = {c: defaultdict(float) for c in CLASSES}
    counts = Counter()
    in_entries = defaultdict(set)
    for entry in entries:
        for w in analyses[entry["id"]]["words"]:
            key = w["text"].lower()
            counts[key] += 1
            in_entries[key].add(entry["id"])
            for c in CLASSES:
                totals[c][key] += w["drop"][c]
    for c in CLASSES:
        ranked = sorted(totals[c], key=totals[c].get, reverse=True)[:25]
        sheet.table(f"Towards {c}", ["word", "total push", "times seen", "mean push", "entries"], [
            [w, round(totals[c][w], 4), counts[w], round(totals[c][w] / counts[w], 4), ", ".join(sorted(in_entries[w])[:6]) + (" ..." if len(in_entries[w]) > 6 else "")]
            for w in ranked
        ], note="total push: the summed fall in that class's probability when the word is masked, across every place it appears")
    sheet.ws.column_dimensions["E"].width = 70


def write_review(wb, rows):
    sheet = Sheet(wb, "review", "How the labels were checked")
    generations = load(WORK / "state.json")["generations"]
    blind = [g for g in generations if g.get("reviewer_label")]
    matched = sum(g["reviewer_label"] == g["class"] for g in blind)
    sheet.table("Your blind review (CP-34)", ["measure", "value"], [
        ["entries labelled blind", len(blind)], ["label matched the intended class", matched],
        ["rejected and regenerated", len(blind) - matched],
    ])
    lines = []
    for name, f in [("rater 1", "second-rater-agreement.json"), ("rater 2", "second-rater-2-agreement.json")]:
        r = load(RESULTS / f)
        lines.append([name, r["rated"], r["agreement"], r["kappa"]])
    sheet.table("Second raters (bar: kappa at least 0.60, CP-32)", ["rater", "entries", "agreed", "Cohen's kappa"], lines)
    disagreements = []
    for name, f in [("rater 1", "second-rater-agreement.json"), ("rater 2", "second-rater-2-agreement.json")]:
        for d in load(RESULTS / f)["disagreements"]:
            model = next(r["predicted"] for r in rows if r["id"] == d["id"])
            disagreements.append([name, d["id"], d["yours"], d["theirs"], model])
    sheet.table("Rater disagreements", ["rater", "id", "intended", "rater's label", "MentalHealthBERT"], disagreements)


def write_baseline(wb, metrics, entries):
    sheet = Sheet(wb, "GPT-5.4 (set aside)", "Zero-shot GPT-5.4 (EV-9). Set aside on the supervisor's advice, 30 October 2026; kept for the record")
    lines = []
    for name, m in metrics["results"].items():
        lines.append([name, m["accuracy"], m["macro_f1"], m["per_class"]["suicidal"]["recall"]])
    sheet.table("All runs", ["run", "accuracy", "macro F1", "suicidal recall"], lines)
    runs = {k: {p["id"]: p["predicted"] for p in load(RESULTS / f)["predictions"]}
            for k, f in [("defined", "baseline-predictions-defined.json"), ("bare", "baseline-predictions-bare.json")]}
    sheet.table("Per entry", ["id", "intended", "defined prompt", "bare prompt"], [
        [e["id"], e["label"], runs["defined"].get(e["id"]), runs["bare"].get(e["id"])] for e in entries
    ])


def write_lexicon(wb):
    ws = wb.create_sheet("lexicon")
    for c, (h, width) in enumerate([("list", 20), ("pattern", 80), ("source", 50)], start=1):
        ws.cell(1, c, h).font = BOLD
        ws.column_dimensions["ABC"[c - 1]].width = width
    r = 2
    for category, terms in LEXICON.items():
        for term, source in terms:
            ws.cell(r, 1, category)
            ws.cell(r, 2, term.replace("\\w*", "...").replace("\\w", "?"))
            ws.cell(r, 3, source)
            r += 1
    ws.cell(r + 1, 1, "Patterns are regular expressions on whole words, ignoring case: | means or, ? makes the letter before it optional, ... means any ending").font = Font(italic=True)


if __name__ == "__main__":
    main()
