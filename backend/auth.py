"""Who is making this request? Every route except /health asks this first."""

from dataclasses import dataclass

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase_auth.errors import AuthError

from supabase_clients import auth_client

# Reads the `Authorization: Bearer <token>` header. auto_error=False hands us
# None for a missing or malformed header, so our own 401 message is used.
# It also adds the Authorize button to the /docs test page.
bearer = HTTPBearer(auto_error=False)


@dataclass
class CurrentUser:
    id: str  # the Supabase Auth uid, the same value as profiles.user_id
    token: str  # the access token, passed on to the database so RLS applies


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> CurrentUser:
    """Check the request's access token and return the signed-in user.

    The app sends the header `Authorization: Bearer <access token>`.
    Anything missing, malformed, expired or wrongly signed gets a 401.
    """
    # None when the header is missing, not "Bearer", or has no token after it.
    if credentials is None:
        raise HTTPException(status_code=401, detail="Not signed in.")

    token = credentials.credentials

    try:
        result = auth_client.get_claims(token)

    except AuthError:
        raise HTTPException(status_code=401, detail="Not signed in.")

    return CurrentUser(id=result["claims"]["sub"], token=token)
