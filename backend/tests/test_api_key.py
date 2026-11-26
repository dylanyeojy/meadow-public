"""Tests for get_api_key (LLM-9, REQ_F405). A blank key must mean no key."""

from api_key import get_api_key
from auth import CurrentUser

USER = CurrentUser(id="user-123", token="the-users-own-token")


def test_returns_the_key_when_set(monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY", "sk-test")
    assert get_api_key(USER) == "sk-test"


def test_blank_key_means_no_key(monkeypatch):
    monkeypatch.setenv("OPENAI_API_KEY", "   ")
    assert get_api_key(USER) is None


def test_missing_key_means_no_key(monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    assert get_api_key(USER) is None
