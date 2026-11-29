"""The RQ1 keyword lists, shared by workbook.py (keyword density) and test3/edit.py (the
lexicon check). Each term is a regular expression matched on whole words, ignoring case."""

import re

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
