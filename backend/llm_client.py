"""Calls an LLM's chat completions API over HTTP with the user's own key (REQ_F307, REQ_F308).

Gemini is the default provider, through Google's OpenAI-compatible endpoint, so
both providers take the same request and return the same reply shape. An OpenAI
key (it starts with "sk-") still goes to OpenAI (LLM-13).

Sent the system prompt and the user message, which carry the journal text,
the four ratings and the memory block. No user id or email.
"""

import json
import logging
import os
from dataclasses import dataclass

import httpx

# Where each provider's chat completions endpoint is, and the model used there (LLM-8, LLM-13).
PROVIDERS = {
    "gemini": {
        "url": "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
        "model": "gemini-4-hydrogen",
    },
    "openai": {
        "url": "https://api.openai.com/v1/chat/completions",
        "model": "gpt-4o-mini",
    },
}
TIMEOUT_SECONDS = 30.0
# HTTP 503: the provider is overloaded and turned the request away. Never retried (CP-79).
BUSY_STATUS = 503

log = logging.getLogger(__name__)


@dataclass(frozen=True)
class Reply:
    """One call's outcome: the reply text, or None on any failure (REQ_F310).

    `busy` is true only when the provider answered HTTP 503, so the app can say
    the AI service is busy instead of offering an immediate retry (CP-79).
    """

    text: str | None
    busy: bool = False


def provider_for(api_key: str) -> str:
    """Which provider a key belongs to (LLM-13): "openai" for an sk- key, otherwise "gemini".

    Gemini keys start with "AIza", but anything that is not an OpenAI key goes to
    Gemini, the default. A wrong key fails at the provider like any bad key (REQ_F310).
    """
    if api_key.startswith("sk-"):
        return "openai"
    else:
        return "gemini"


def prompt_logging_on() -> bool:
    """True when LOG_PROMPTS=true in .env. Development only: the log holds journal text.

    Read on every call, so changing .env needs only a restart, not a code change.
    """
    return os.environ.get("LOG_PROMPTS", "").strip().lower() == "true"


def log_call(label: str, system_prompt: str, user_message: str, reply: str | None) -> None:
    """Print one call to the backend terminal, so the prompts can be checked by eye. Never the key."""
    log.info(
        "\n--- %s: system prompt ---\n%s\n--- %s: user message ---\n%s\n--- %s: reply ---\n%s\n",
        label, system_prompt, label, user_message, label, reply,
    )


def generate(
    api_key: str,
    system_prompt: str,
    user_message: str,
    response_format: dict | None = None,
) -> str | None:
    """The model's reply, or None on any failure: network, timeout, bad key, or an empty or malformed reply.

    Never invents text. The caller shows the path's fallback instead (REQ_F310, REQ_F405).
    `response_format` is only for generate_json; the AI response leaves it out.
    """
    reply = generate_reply(api_key, system_prompt, user_message, response_format)
    return reply.text


def generate_reply(
    api_key: str,
    system_prompt: str,
    user_message: str,
    response_format: dict | None = None,
) -> Reply:
    """As generate, but also says whether a failure was a busy provider (CP-79)."""
    name = provider_for(api_key)
    provider = PROVIDERS[name]
    payload = {
        "model": provider["model"],
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ],
    }
    if response_format is not None:
        payload["response_format"] = response_format

    reply = post_chat(name, api_key, payload)

    if prompt_logging_on():
        # The memory update names its schema; the AI response has none.
        label = response_format["json_schema"]["name"] if response_format else "ai_response"
        log_call(label, system_prompt, user_message, reply.text)

    return reply


def post_chat(name: str, api_key: str, payload: dict) -> Reply:
    """Send one request to provider `name`. The trimmed reply text, or no text on any failure.

    A failure is logged with its reason only (the status code or the error type),
    never the key, the prompt or the provider's reply, which can quote the journal.
    """
    try:
        response = httpx.post(
            PROVIDERS[name]["url"],
            headers={"Authorization": f"Bearer {api_key}"},
            json=payload,
            timeout=TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        reply = response.json()["choices"][0]["message"]["content"]

    except httpx.HTTPStatusError as error:
        status = error.response.status_code
        log.warning("LLM call to %s failed: HTTP %s", name, status)
        return Reply(text=None, busy=status == BUSY_STATUS)
    except httpx.HTTPError as error:
        log.warning("LLM call to %s failed: %s", name, type(error).__name__)
        return Reply(text=None)
    except (ValueError, KeyError, IndexError, TypeError):
        log.warning("LLM call to %s failed: the reply was not in the expected shape", name)
        return Reply(text=None)

    if not isinstance(reply, str) or reply.strip() == "":
        log.warning("LLM call to %s failed: the reply was empty", name)
        return Reply(text=None)
    else:
        return Reply(text=reply.strip())


def generate_json(
    api_key: str, system_prompt: str, user_message: str, name: str, schema: dict
) -> dict | None:
    """A reply that must match `schema` (structured output), parsed, or None on any failure.

    Used by the memory update. A refusal comes back with no content, so it is None too.
    The caller still checks every value: the schema fixes the shape, not the meaning.
    """
    text = generate(
        api_key,
        system_prompt,
        user_message,
        response_format={
            "type": "json_schema",
            "json_schema": {"name": name, "strict": True, "schema": schema},
        },
    )
    if text is None:
        return None

    try:
        value = json.loads(text)
    except ValueError:
        return None

    return value if isinstance(value, dict) else None
