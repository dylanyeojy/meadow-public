"""Tests for the LLM client (REQ_F307, REQ_F310, REQ_F405): None on any failure, never invented text."""

import httpx
import pytest

import llm_client
from llm_client import generate, generate_json

REQUEST = httpx.Request("POST", llm_client.OPENAI_URL)


def reply_with(monkeypatch, status=200, body=None, error=None):
    """Replace httpx.post. Returns the keyword arguments of each call."""
    sent = []

    def fake_post(url, **kwargs):
        sent.append(kwargs)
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
    assert sent[0]["json"]["model"] == "gpt-4o-mini"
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
