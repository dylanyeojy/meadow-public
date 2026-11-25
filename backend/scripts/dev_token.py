"""Print an access token for a test account, to try routes by hand.

Development only. Run from the backend folder:

    .venv/Scripts/python scripts/dev_token.py

then send the token with curl:

    curl -H "Authorization: Bearer <token>" http://127.0.0.1:8000/profile

Tokens expire after about an hour; run this again for a fresh one.
"""

import sys
from getpass import getpass
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from supabase_clients import auth_client  # noqa: E402

email = input("Email: ")
password = getpass("Password (hidden): ")
response = auth_client.sign_in_with_password({"email": email, "password": password})
print(response.session.access_token)
