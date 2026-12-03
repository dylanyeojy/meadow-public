"""The user's own LLM key (LLM-9, NF002): encrypted before it is stored, decrypted only to make a call.

Fernet, from the cryptography package: AES encryption with an HMAC, so a
tampered value, or one written under a different encryption key, fails to
decrypt instead of giving garbage. The encryption key lives only in the
backend's environment (KEY_ENCRYPTION_KEY), never in the database, so access
to the database alone cannot read a stored key. Row-level security is the
second, separate defence. The key is never returned to the app, encrypted or
otherwise (DATA-10).
"""

import logging
import os

from cryptography.fernet import Fernet, InvalidToken
from dotenv import load_dotenv

from auth import CurrentUser
from supabase_clients import user_db

load_dotenv()
log = logging.getLogger(__name__)


def cipher() -> Fernet:
    """Read on each use, so a missing setting fails loudly on the first key operation."""
    return Fernet(os.environ["KEY_ENCRYPTION_KEY"])


def encrypt_key(plain: str) -> str:
    """The text stored in profiles.encrypted_api_key.

    Fernet works on bytes, not text, and the column holds text, so the key
    is turned into bytes, encrypted, then turned back into text to store.
    encode() and decode() only change the format; encrypt() is the one step
    that hides the key.
    """
    plain_bytes = plain.encode()
    encrypted_bytes = cipher().encrypt(plain_bytes)
    encrypted_text = encrypted_bytes.decode()
    return encrypted_text


def decrypt_key(stored: str) -> str | None:
    """The plain key, or None if the stored value cannot be decrypted.

    That happens only if the encryption key changed or the value was altered.
    The check-in then takes the no-key path (REQ_F405), and the user can paste
    their key again. The same three steps as encrypt_key, in reverse.
    """
    encrypted_bytes = stored.encode()
    try:
        plain_bytes = cipher().decrypt(encrypted_bytes)
    except InvalidToken:
        log.warning("A stored API key could not be decrypted")
        return None
    plain = plain_bytes.decode()
    return plain


def get_api_key(user: CurrentUser) -> str | None:
    """The user's own key, to call the LLM with, or None when they have not stored one (REQ_F405, the no-key paths)."""
    with user_db(user.token) as db:
        response = (
            db.table("profiles")
            .select("encrypted_api_key")
            .eq("user_id", user.id)
            .execute()
        )

    if not response.data or not response.data[0]["encrypted_api_key"]:
        return None
    return decrypt_key(response.data[0]["encrypted_api_key"])
