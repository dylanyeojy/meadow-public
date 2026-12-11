"""Tries one real key against its provider, for development only (LLM-13).

Sends one made-up check-in's AI response call and one memory update call,
the same two calls a check-in makes, and prints how long each took, the reply,
and whether the memory update came back in the shape the backend needs.
Uses 2 of the key's requests. The key is read from the environment and never printed.

Run it from the backend folder (PowerShell):

    $env:LLM_TEST_KEY = "paste your key here"
    .venv/Scripts/python -m scripts.try_llm_key
    Remove-Item Env:LLM_TEST_KEY

It is never used by the tests or the real app.
"""

import json
import os
import time
from datetime import date

import httpx

import llm_client
import prompts
from memory_update import SCHEMA, SYSTEM_PROMPT, update_message

JOURNAL = (
    "Long day. I finally submitted the database assignment after two late nights, "
    "and my group is meeting on Friday to plan the presentation. I'm tired but "
    "relieved, and I want to sleep properly this weekend."
)
USER_MESSAGE = f"""Written on Friday 11 December 2026.

Today's ratings, 1 to 5, where 5 is best on every scale:
- Mood (low to bright): 3
- Sleep quality (poor to restful): 2
- Anxiety (tense to calm): 3
- Social connectedness (alone to connected): 4

<memory>
None yet.
</memory>

<journal>
{JOURNAL}
</journal>"""


# Keeps the last raw response, so a failure can show what the provider sent back.
last_response = {}
real_post = httpx.post


def recording_post(url, **kwargs):
    """httpx.post, but remembers the response (or the exception) for show_failure."""
    last_response.clear()
    try:
        response = real_post(url, **kwargs)
        last_response["response"] = response
        return response
    except Exception as error:
        last_response["error"] = error
        raise


def show_failure() -> None:
    """Print what came back: the status, then the body with any reply text cut short. Never the key."""
    if "error" in last_response:
        print(f"   Request error: {type(last_response['error']).__name__}: {last_response['error']}")
        return
    response = last_response.get("response")
    if response is None:
        print("   No request was sent.")
        return
    print(f"   HTTP status: {response.status_code}")
    try:
        body = json.dumps(response.json(), indent=2)
    except ValueError:
        body = response.text
    print(f"   Body: {body[:2000]}" if body else "   Empty body")


def timed(call):
    """Run `call`, returning its result and the seconds it took."""
    start = time.perf_counter()
    result = call()
    return result, time.perf_counter() - start


def main() -> None:
    key = os.environ.get("LLM_TEST_KEY", "").strip()
    if not key:
        print("Set LLM_TEST_KEY first (see the top of this file).")
        return

    llm_client.httpx.post = recording_post
    provider = llm_client.provider_for(key)
    model = llm_client.PROVIDERS[provider]["model"]
    print(f"Provider: {provider}, model: {model}, timeout {llm_client.TIMEOUT_SECONDS:.0f}s\n")

    system = prompts.system_prompt("standard", "standard_all_clear")
    reply, seconds = timed(lambda: llm_client.generate(key, system, USER_MESSAGE))
    print(f"1. AI response: {seconds:.1f}s")
    if reply is None:
        print("   Failed: no reply. What came back:")
        show_failure()
        return
    print(f"   {len(reply.split())} words:\n\n{reply}\n")

    memory_message = update_message([], JOURNAL, reply, date(2026, 12, 11))
    result, seconds = timed(
        lambda: llm_client.generate_json(key, SYSTEM_PROMPT, memory_message, "memory_update", SCHEMA)
    )
    print(f"2. Memory update: {seconds:.1f}s")
    if result is None:
        print("   Failed: no reply, or the reply was not a JSON object. What came back:")
        show_failure()
        return

    missing = [field for field in SCHEMA["required"] if field not in result]
    extra = [field for field in result if field not in SCHEMA["properties"]]
    if missing or extra:
        print(f"   Wrong shape. Missing: {missing}, unexpected: {extra}")
    else:
        print("   Right shape.")
    print(f"   {result}")


if __name__ == "__main__":
    main()
