"""Shared test setup. pytest runs this file before any test file.

The backend reads its settings from backend/.env when its modules are
imported. Tests must not depend on that file or reach the real Supabase
project or classifier, so placeholder values are set here first. load_dotenv
never overwrites a variable that is already set, so these win.
"""

import os

os.environ["SUPABASE_URL"] = "https://supabase.test"
os.environ["SUPABASE_PUBLISHABLE_KEY"] = "test-publishable-key"
os.environ["CLASSIFIER_URL"] = "http://classifier.test"
