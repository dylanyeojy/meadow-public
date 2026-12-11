"""Tests for the LLM client (REQ_F307, REQ_F310, REQ_F405): None on any failure, never invented text.

Also LLM-13: the key decides the provider. Gemini is the default; an OpenAI key (sk-) still works.
"""

import httpx
import pytest

import llm_client
from llm_client import Reply, generate, generate_json, generate_reply, provider_for

REQUEST = httpx.Request("POST", llm_client.PROVIDERS["gemini"]["url"])


def reply_with(monkeypatch, status=200, body=None, error=None):
    """Replace httpx.post. Returns the keyword arguments of each call."""
    sent = []

    def fake_post(url, **kwargs):
        sent.append({"url": url, **kwargs})
        if error:
            raise error
        return httpx.Response(status, json=body, request=REQUEST)

    monkeypatch.setattr(llm_client.httpx, "post", fake_post)
    return sent


def content(text):
    return {"choices": [{"message": {"role": "assistant", "content": text}}]}


def test_req_f307_returns_the_trimmed_reply_and_sends_the_key(monkeypatch):
    sent = reply_with(monkeypatch, body=content("  Hello there.  "))
    assert generate("sk-test", "system", "user") == "Hello there."
    assert sent[0]["headers"] == {"Authorization": "Bearer sk-test"}
    assert sent[0]["json"]["messages"] == [
        {"role": "system", "content": "system"},
        {"role": "user", "content": "user"},
    ]
    assert "response_format" not in sent[0]["json"]


@pytest.mark.parametrize(
    "case",
    [
        {"status": 401, "body": {"error": "bad key"}},
        {"error": httpx.ConnectTimeout("slow")},
        {"body": content("   ")},
        {"body": content(None)},  # what a refusal looks like
        {"body": {"choices": []}},
        {"body": {"unexpected": True}},
    ],
    ids=["bad_key", "timeout", "blank", "no_content", "no_choices", "wrong_shape"],
)
def test_req_f310_any_failure_is_none(monkeypatch, case):
    reply_with(monkeypatch, **case)
    assert generate("sk-test", "system", "user") is None


def test_req_f308_generate_json_parses_and_asks_for_the_schema(monkeypatch):
    sent = reply_with(monkeypatch, body=content('{"archive_ids": []}'))
    schema = {"type": "object"}
    assert generate_json("sk-test", "system", "user", "memory_update", schema) == {"archive_ids": []}
    assert sent[0]["json"]["response_format"] == {
        "type": "json_schema",
        "json_schema": {"name": "memory_update", "strict": True, "schema": schema},
    }


@pytest.mark.parametrize("text", ["not json", "[1, 2]", '"a string"'], ids=["invalid", "list", "string"])
def test_req_f308_generate_json_rejects_anything_but_an_object(monkeypatch, text):
    reply_with(monkeypatch, body=content(text))
    assert generate_json("sk-test", "system", "user", "memory_update", {}) is None


def test_prompts_are_logged_only_when_switched_on(monkeypatch, caplog):
    reply_with(monkeypatch, body=content("Hello there."))
    caplog.set_level("INFO", logger="llm_client")

    monkeypatch.delenv("LOG_PROMPTS", raising=False)
    generate("sk-test", "the system prompt", "the journal")
    assert caplog.records == []

    monkeypatch.setenv("LOG_PROMPTS", "true")
    generate("sk-test", "the system prompt", "the journal")
    assert "ai_response: system prompt" in caplog.text
    assert "the system prompt" in caplog.text
    assert "the journal" in caplog.text
    assert "Hello there." in caplog.text
    assert "sk-test" not in caplog.text  # never the key


def test_req_f308_generate_json_failure_is_none(monkeypatch):
    reply_with(monkeypatch, status=500, body={})
    assert generate_json("sk-test", "system", "user", "memory_update", {}) is None


@pytest.mark.parametrize(
    "key, provider",
    [
        ("sk-test", "openai"),
        ("sk-proj-abc123", "openai"),
        ("AIzaSyTest123", "gemini"),
        ("any-other-key", "gemini"),
    ],
    ids=["openai", "openai_project", "gemini", "unknown_defaults_to_gemini"],
)
def test_llm13_the_key_decides_the_provider(key, provider):
    assert provider_for(key) == provider


def test_llm13_a_gemini_key_is_sent_to_gemini_hydrogen(monkeypatch):
    sent = reply_with(monkeypatch, body=content("Hello there."))
    assert generate("AIzaSyTest123", "system", "user") == "Hello there."
    assert sent[0]["url"] == "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
    assert sent[0]["headers"] == {"Authorization": "Bearer AIzaSyTest123"}
    assert sent[0]["json"]["model"] == "gemini-4-hydrogen"


def test_llm13_an_openai_key_is_still_sent_to_openai(monkeypatch):
    sent = reply_with(monkeypatch, body=content("Hello there."))
    assert generate("sk-test", "system", "user") == "Hello there."
    assert sent[0]["url"] == "https://api.openai.com/v1/chat/completions"
    assert sent[0]["json"]["model"] == "gpt-4o-mini"


def test_llm13_generate_json_asks_gemini_for_the_same_schema(monkeypatch):
    sent = reply_with(monkeypatch, body=content('{"archive_ids": []}'))
    schema = {"type": "object"}
    assert generate_json("AIzaSyTest123", "system", "user", "memory_update", schema) == {"archive_ids": []}
    assert sent[0]["json"]["model"] == "gemini-4-hydrogen"
    assert sent[0]["json"]["response_format"]["json_schema"]["schema"] == schema


def test_a_failed_call_logs_its_status_code_but_never_the_key_or_body(monkeypatch, caplog):
    reply_with(monkeypatch, status=503, body={"error": {"message": "the journal text"}})
    caplog.set_level("WARNING", logger="llm_client")

    assert generate("AIzaSyTest123", "system", "the journal text") is None
    assert "503" in caplog.text
    assert "gemini" in caplog.text
    assert "AIzaSyTest123" not in caplog.text
    assert "the journal text" not in caplog.text


def test_a_failed_request_logs_the_error_type(monkeypatch, caplog):
    reply_with(monkeypatch, error=httpx.ReadTimeout("slow"))
    caplog.set_level("WARNING", logger="llm_client")

    assert generate("sk-test", "system", "user") is None
    assert "ReadTimeout" in caplog.text
    assert "openai" in caplog.text


def test_req_f310_a_busy_provider_is_marked_busy_and_tried_only_once(monkeypatch):
    # HTTP 503: the provider is overloaded. Not retried, since it would fail the same way (CP-79).
    sent = reply_with(monkeypatch, status=503, body={"error": "overloaded"})
    assert generate_reply("AIza-test", "system", "user") == Reply(text=None, busy=True)
    assert len(sent) == 1


@pytest.mark.parametrize(
    "case",
    [
        {"status": 429, "body": {}},
        {"status": 500, "body": {}},
        {"error": httpx.ConnectTimeout("slow")},
        {"body": content("   ")},
    ],
    ids=["quota", "server_error", "timeout", "blank"],
)
def test_req_f310_other_failures_are_not_marked_busy(monkeypatch, case):
    reply_with(monkeypatch, **case)
    assert generate_reply("AIza-test", "system", "user") == Reply(text=None, busy=False)


def test_req_f307_a_reply_is_not_busy(monkeypatch):
    reply_with(monkeypatch, body=content("Hello there."))
    assert generate_reply("AIza-test", "system", "user") == Reply(text="Hello there.", busy=False)
