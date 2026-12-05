"""Connections to Supabase.

Every database call is made with the signed-in user's own token, so
row-level security applies (NF002). The secret key is used in one place
only, admin_auth(), to delete an account.
"""

import os

from dotenv import load_dotenv
from postgrest import SyncPostgrestClient
from supabase_auth import SyncGoTrueClient
from supabase_auth._sync.gotrue_admin_api import SyncGoTrueAdminAPI

load_dotenv()

SUPABASE_URL = os.environ["SUPABASE_URL"]
SUPABASE_PUBLISHABLE_KEY = os.environ["SUPABASE_PUBLISHABLE_KEY"]

# One client, shared by every request, for checking access tokens. It keeps
# the project's public signing keys in memory, so most checks need no
# network call. It never holds a session of its own.
auth_client = SyncGoTrueClient(
    url=f"{SUPABASE_URL}/auth/v1",
    headers={"apikey": SUPABASE_PUBLISHABLE_KEY},
    auto_refresh_token=False,
    persist_session=False,
)


def user_db(token: str) -> SyncPostgrestClient:
    """A database client that acts as the user who owns this token.

    Use it in a `with` block so its connection is closed afterwards:

        with user_db(user.token) as db:
            db.table("profiles").select("*").execute()
    """
    return SyncPostgrestClient(
        f"{SUPABASE_URL}/rest/v1",
        headers={
            "Accept": "application/json",
            "Content-Type": "application/json",
            "apikey": SUPABASE_PUBLISHABLE_KEY,
            "Authorization": f"Bearer {token}",
        },
    )


def admin_auth() -> SyncGoTrueAdminAPI:
    """Supabase Auth's admin API, with the secret key. For DELETE /account only.

    The secret key bypasses row-level security, so it is read here, when an
    account is deleted, and never kept in a shared client. Sent as the
    apikey header only: the new sb_secret_ keys are not tokens, and Supabase
    turns the header into admin access itself.
    """
    secret_key = os.environ["SUPABASE_SECRET_KEY"]
    return SyncGoTrueAdminAPI(
        url=f"{SUPABASE_URL}/auth/v1",
        headers={"apikey": secret_key},
    )
