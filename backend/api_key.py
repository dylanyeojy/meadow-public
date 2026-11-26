"""Where the LLM key for a check-in comes from (LLM-9).

Temporary, for development: every user shares the one key in backend/.env.
In week 9 only the body of get_api_key changes, to decrypt the user's own
key from profiles.encrypted_api_key. The callers stay the same.
The key is never returned to the app (NF002).
"""

import os

from dotenv import load_dotenv

from auth import CurrentUser

load_dotenv()


def get_api_key(user: CurrentUser) -> str | None:
    """The key to call the LLM with, or None when there is none (REQ_F405, the no-key paths).

    `user` is unused until week 9, when each user's own key is read.
    """
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    return key or None
