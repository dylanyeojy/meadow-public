"""The five starter quotes every new user begins with (PR-9, CP-71).

They are added to the user's own quotes when their profile is created, as
ordinary rows: the user can edit or delete them like any quote they write.
The author is part of the text, after a hyphen, since a quote has only its
text. Each is checked against its source, since famous quotes are often
misattributed:

- Robert Frost, "A Servant to Servants", North of Boston (1914)
- Seneca, Letters to Lucilius, letter 13 (R. M. Gummere's translation)
- Lao Tzu, Tao Te Ching, chapter 64 (the common English rendering)
- Emily Dickinson, "Hope" is the thing with feathers (poem 254 in Johnson's numbering)
- Mary Anne Radmacher, who wrote it and has confirmed it as hers
"""

STARTER_QUOTES = [
    "The best way out is always through. - Robert Frost",
    "We suffer more often in imagination than in reality. - Seneca",
    "A journey of a thousand miles begins with a single step. - Lao Tzu",
    "Hope is the thing with feathers that perches in the soul. - Emily Dickinson",
    "Courage doesn't always roar. Sometimes courage is the quiet voice at the end of the day saying, 'I will try again tomorrow.' - Mary Anne Radmacher",
]
