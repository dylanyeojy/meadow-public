"""The Memory Engine's read path (REQ_F306, MEM-6).

Compiles the user's identity fields (profiles, the user's own) and every
active fact (memories, written by the update call) into one block of text
for the response prompt. An empty block is an ordinary first use, not an
error. No vector database and no retrieval: every active fact goes in (MEM-11).
The write path (REQ_F308) is separate.
"""

from auth import CurrentUser
from supabase_clients import user_db

EMPTY_BLOCK = "Nothing recorded yet."

IDENTITY_FIELDS = [
    ("name", "Name"),
    ("university", "University"),
    ("course", "Course"),
    ("year_of_study", "Year of study"),
]

FACT_HEADINGS = {
    "durable": "Durable facts (ongoing):",
    "temporary": "Temporary facts (situational, and may have passed):",
}


def memory_block(profile: dict | None, facts: list[dict]) -> str:
    """The block for the prompt. Pure: profile row and active facts in, text out.

    Empty identity fields are left out. Facts keep their stored text exactly
    (MEM-4), grouped durable first, in the order given.
    """
    lines = []

    if profile:
        for field, label in IDENTITY_FIELDS:
            if profile.get(field):
                lines.append(f"{label}: {profile[field]}")

    # One pass: each fact goes straight into its category's list.
    grouped = {"durable": [], "temporary": []}
    for fact in facts:
        grouped[fact["category"]].append(fact["fact_text"])

    for category, heading in FACT_HEADINGS.items():
        texts = grouped[category]
        if texts:
            if lines:
                lines.append("")  # a blank line between groups
            lines.append(heading)
            for text in texts:
                lines.append(f"- {text}")

    return "\n".join(lines) if lines else EMPTY_BLOCK


def load_memory_block(user: CurrentUser) -> str:
    """Read the user's identity fields and active facts, with their own token (NF002)."""
    with user_db(user.token) as db:
        profile = (
            db.table("profiles")
            .select("name, university, course, year_of_study")
            .eq("user_id", user.id)
            .execute()
        )
        facts = (
            db.table("memories")
            .select("fact_text, category")
            .eq("user_id", user.id)
            .eq("status", "active")
            .order("updated_at", desc=True)
            .execute()
        )

    return memory_block(profile.data[0] if profile.data else None, facts.data)
