import logging
from typing import Literal
from datetime import datetime
from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException
from pydantic import BaseModel, Field, field_validator

from auth import CurrentUser, get_current_user
from supabase_clients import user_db
from classifier_client import classify
from routing import route
from api_key import get_api_key
from llm_client import generate
from prompts import system_prompt, user_message
from memory import load_memory_block
from memory_update import update_memory
from clock import malaysia_date

MIN_JOURNAL_WORDS = 10
app = FastAPI(title="Meadow backend")

# Show Meadow's own INFO lines (the LOG_PROMPTS output) in the terminal.
# httpx stays at WARNING, or every Supabase request would be printed too.
logging.basicConfig(level=logging.INFO, format="%(levelname)s:     %(name)s: %(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)


class Hotline(BaseModel):
    name: str
    number: str
    hours: str


# Fixed content, never generated (REQ_F403, REQ_F404). Exactly these two.
CRISIS_HOTLINES = [
    Hotline(
        name="MIASA Crisis Helpline",
        number="1800-180-066",
        hours="24 hours · free and confidential",
    ),
    Hotline(
        name="Befrienders KL",
        number="03-7627 2929",
        hours="24 hours · emotional support",
    ),
]


class ReminderConfig(BaseModel):
    enabled: bool
    times: list[str]  # 24-hour local times, sorted, at most four
    days: list[int]  # seven entries, Sunday first; 1 means remind that day


class Profile(BaseModel):
    name: str
    university: str | None
    course: str | None
    year_of_study: str | None
    reminder_config: ReminderConfig
    has_api_key: bool  # never the key itself (NF002)


class ProfileUpdate(BaseModel):
    name: str | None = None
    university: str | None = None
    course: str | None = None
    year_of_study: str | None = None
    reminder_config: ReminderConfig | None = None


class CheckInCreate(BaseModel):
    mood: int = Field(ge=1, le=5)
    sleep_quality: int = Field(ge=1, le=5)
    anxiety: int = Field(ge=1, le=5)
    social_connectedness: int = Field(ge=1, le=5)
    journal_text: str
    template_used: Literal["gratitude", "self_reflection", "brain_dump"] | None = None

    @field_validator("journal_text")
    @classmethod
    def has_minimum_words(cls, value: str) -> str:
        if len(value.split()) < MIN_JOURNAL_WORDS:
            raise ValueError(f"Write at least {MIN_JOURNAL_WORDS} words.")
        return value


class Display(BaseModel):
    """Which screen the app draws. A layout name, never a route or a label."""

    kind: Literal[
        "response",  # standard path, screen 10
        "response_gentle",  # heightened path, screen 11
        "crisis",
        "classification_unavailable",  # REQ_F311
        "generation_failed",  # REQ_F310, standard path
        "supportive_fallback",  # REQ_F310, heightened path
        "no_api_key",
    ]
    body: str | None = None  # the AI response, from week 8
    hotlines: list[Hotline] | None = None  # crisis only, fixed content
    retryable: bool = False


class CheckInResult(BaseModel):
    check_in_id: str
    created_at: datetime
    outcome: Literal["complete", "no_response"]
    display: Display


@app.get("/health")
def health() -> dict[str, str]:
    """Lets the app, or a person, check that the backend is up."""
    return {"status": "ok"}


@app.get("/profile")
def get_profile(user: CurrentUser = Depends(get_current_user)) -> Profile:
    """The signed-in user's profile (REQ_F106).

    404 means the user has an account but no profile yet, so the app sends
    them to onboarding.
    """
    with user_db(user.token) as db:
        response = (
            db.table("profiles")
            .select(
                "name, university, course, year_of_study, reminder_config, encrypted_api_key"
            )
            .eq("user_id", user.id)
            .execute()
        )

    if not response.data:
        raise HTTPException(status_code=404, detail="No profile yet.")

    row = response.data[0]
    return Profile(
        name=row["name"],
        university=row["university"],
        course=row["course"],
        year_of_study=row["year_of_study"],
        reminder_config=row["reminder_config"],
        has_api_key=row["encrypted_api_key"] is not None,
    )


@app.patch("/profile")
def patch_profile(
    body: ProfileUpdate, user: CurrentUser = Depends(get_current_user)
) -> Profile:
    """Save onboarding step 2 and later edits (REQ_F106). Creates the row on the first save."""
    changes = body.model_dump(exclude_unset=True)

    with user_db(user.token) as db:
        db.table("profiles").upsert({**changes, "user_id": user.id}).execute()

    return get_profile(user)


@app.post("/check-ins")
def create_check_in(
    body: CheckInCreate,
    background_tasks: BackgroundTasks,
    user: CurrentUser = Depends(get_current_user),
) -> CheckInResult:
    with user_db(user.token) as db:
        response = (
            db.table("check_ins")
            .insert({**body.model_dump(), "user_id": user.id})
            .execute()
        )

    row = response.data[0]
    probabilities = classify(body.journal_text)

    if probabilities is None:
        return CheckInResult(
            check_in_id=row["id"],
            created_at=row["created_at"],
            outcome="no_response",
            display=Display(kind="classification_unavailable", retryable=True),
        )

    decision = route(
        probabilities,
        body.mood,
        body.sleep_quality,
        body.anxiety,
        body.social_connectedness,
    )

    with user_db(user.token) as db:
        response = (
            db.table("check_ins")
            .update(
                {
                    "classification_label": decision.top_label,
                    "class_probabilities": probabilities,
                    "distress_score": decision.distress_score,
                    "route": decision.path,
                }
            )
            .eq("id", row["id"])
            .execute()
        )

    # The AI response, shaped by the route (REQ_F307). The model never chooses the path.
    api_key = get_api_key(user)
    prompt = system_prompt(decision.path, decision.case)
    message = user_message(
        decision,
        body.mood,
        body.sleep_quality,
        body.anxiety,
        body.social_connectedness,
        body.journal_text,
        load_memory_block(user),  # REQ_F306, read before the prompt is built
        malaysia_date(row["created_at"]),  # so dated facts read correctly
    )

    # Crisis first: no key and a failed call both end on the static crisis layout (REQ_F405).
    if decision.path == "crisis":
        reply = generate(api_key, prompt, message) if api_key else None

        if reply is None:
            return CheckInResult(
                check_in_id=row["id"],
                created_at=row["created_at"],
                outcome="no_response",
                display=Display(
                    kind="crisis", hotlines=CRISIS_HOTLINES, retryable=True
                ),
            )

        with user_db(user.token) as db:
            db.table("check_ins").update({"llm_response": reply}).eq(
                "id", row["id"]
            ).execute()

        # REQ_F308: memory updates after every generated reply, crisis included (CP-61).
        # The update never records self-harm or suicide content.
        background_tasks.add_task(
            update_memory, user, api_key, body.journal_text, reply, malaysia_date(row["created_at"])
        )

        return CheckInResult(
            check_in_id=row["id"],
            created_at=row["created_at"],
            outcome="complete",
            display=Display(kind="crisis", body=reply, hotlines=CRISIS_HOTLINES),
        )

    # Standard and heightened from here. No hotlines on either.
    if not api_key:
        # LLM-9: saved, no response, and the app points to the key field.
        return CheckInResult(
            check_in_id=row["id"],
            created_at=row["created_at"],
            outcome="no_response",
            display=Display(kind="no_api_key", retryable=True),
        )

    reply = generate(api_key, prompt, message)
    heightened = decision.path == "heightened"

    if reply is None:
        # REQ_F310: fixed supportive message on heightened, a plain error on standard.
        # Nothing is invented on either.
        return CheckInResult(
            check_in_id=row["id"],
            created_at=row["created_at"],
            outcome="no_response",
            display=Display(
                kind="supportive_fallback" if heightened else "generation_failed",
                retryable=True,
            ),
        )

    with user_db(user.token) as db:
        db.table("check_ins").update({"llm_response": reply}).eq(
            "id", row["id"]
        ).execute()

    # REQ_F308: the memory update runs after this response is sent (MEM-7).
    background_tasks.add_task(
        update_memory, user, api_key, body.journal_text, reply, malaysia_date(row["created_at"])
    )

    return CheckInResult(
        check_in_id=row["id"],
        created_at=row["created_at"],
        outcome="complete",
        display=Display(
            kind="response_gentle" if heightened else "response", body=reply
        ),
    )
