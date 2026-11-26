"""Calls the OpenAI chat completions API over HTTP with the user's own key (REQ_F307).

Sent the system prompt and the user message, which carry the journal text,
the four ratings and the memory block. No user id or email.
"""

import httpx

OPENAI_URL = "https://api.openai.com/v1/chat/completions"
TIMEOUT_SECONDS = 30.0
MODEL = "gpt-4o-mini"


def generate(api_key: str, system_prompt: str, user_message: str) -> str | None:
    """The model's reply, or None on any failure: network, timeout, bad key, or an empty or malformed reply.

    Never invents text. The caller shows the path's fallback instead (REQ_F310, REQ_F405).
    """
    try:
        response = httpx.post(
            OPENAI_URL,
            headers={"Authorization": f"Bearer {api_key}"},
            json={
                "model": MODEL,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_message},
                ],
            },
            timeout=TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        reply = response.json()["choices"][0]["message"]["content"]

        if not isinstance(reply, str) or reply.strip() == "":
            return None
        else:
            return reply.strip()

    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
        return None
