import logging
from typing import Annotated, Literal
from datetime import date, datetime, time, timedelta
from uuid import UUID
from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Query, Response
from pydantic import BaseModel, Field, field_validator

from auth import CurrentUser, get_current_user
from supabase_clients import admin_auth, user_db
from classifier_client import classify
from routing import route
from api_key import encrypt_key, get_api_key
from llm_client import generate, generate_reply
from prompts import DASS21_SYSTEM, dass21_message, system_prompt, user_message
from memory import load_memory_block
from memory_update import update_memory
from dass21 import raw_scores, scored, show_support
from quotes import STARTER_QUOTES
import clock
from clock import MALAYSIA, malaysia_date

MIN_JOURNAL_WORDS = 10
app = FastAPI(title="Meadow backend")

# Show Meadow's own INFO lines (the LOG_PROMPTS output) in the terminal.
# httpx stays at WARNING, or every Supabase request would be printed too.
logging.basicConfig(level=logging.INFO, format="%(levelname)s:     %(name)s: %(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)
log = logging.getLogger(__name__)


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


# What a profile row holds until the user sets reminders: the column's
# default is an empty object, saved when onboarding's reminder step is skipped
# (REQ_F107).
REMINDERS_OFF = ReminderConfig(enabled=False, times=[], days=[0] * 7)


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


class ApiKeyIn(BaseModel):
    api_key: str


class ApiKeyStatus(BaseModel):
    """All the app learns about a stored key (DATA-10)."""

    has_api_key: bool


# Generous for any Gemini or OpenAI key format, and stops a pasted essay being stored
MAX_API_KEY_LENGTH = 512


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
        "provider_busy",  # REQ_F310, standard path, the provider answered 503 (CP-79)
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


class CheckInSummary(BaseModel):
    """One entry in the history list. Raw ratings only, as the user entered them."""

    id: str
    created_at: datetime
    mood: int
    sleep_quality: int
    anxiety: int
    social_connectedness: int
    has_response: bool


class TodayCheckIn(BaseModel):
    """Today's check-in, if there is one: its id only, nothing about its content."""

    id: str | None


class CheckInDetail(BaseModel):
    """One past entry for day detail. No label, probabilities, score or route."""

    id: str
    created_at: datetime
    mood: int
    sleep_quality: int
    anxiety: int
    social_connectedness: int
    journal_text: str
    display: Display


class Memory(BaseModel):
    """One stored fact for the Memory screen (REQ_F501). expires_on stays in the backend."""

    id: str
    fact_text: str
    category: Literal["durable", "temporary"]
    status: Literal["active", "historical"]
    created_at: datetime
    updated_at: datetime


class MemoryUpdate(BaseModel):
    """A user edit (REQ_F502). Either field, or both."""

    fact_text: str | None = None
    category: Literal["durable", "temporary"] | None = None

    @field_validator("fact_text")
    @classmethod
    def not_blank(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("A memory cannot be empty.")
        return value


MEMORY_COLUMNS = "id, fact_text, category, status, created_at, updated_at"


# What the history endpoints read. The route is read only to choose the
# layout in stored_display, and is never sent to the app.
SUMMARY_COLUMNS = "id, created_at, mood, sleep_quality, anxiety, social_connectedness, llm_response"
DETAIL_COLUMNS = f"{SUMMARY_COLUMNS}, journal_text, route"


def todays_check_in_id(db, user_id: str) -> str | None:
    """The id of the user's check-in today, or None, for the one-check-in-a-day rule.

    Today is the Malaysian calendar day, midnight to midnight at UTC+8, the same
    window GET /check-ins uses. If a day holds several entries (development data
    from before the rule), the latest is returned, as the calendar shows it.
    """
    today = malaysia_date(clock.now())
    start = datetime.combine(today, time(), MALAYSIA)
    end = start + timedelta(days=1)
    response = (
        db.table("check_ins")
        .select("id")
        .eq("user_id", user_id)
        .gte("created_at", start.isoformat())
        .lt("created_at", end.isoformat())
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    if not response.data:
        return None
    return response.data[0]["id"]


def stored_display(route: str | None, llm_response: str | None) -> Display:
    """The layout for a saved entry, so it reopens the way it looked on the day. Pure.

    A crisis entry always carries the hotlines, with or without a reply (REQ_F403,
    REQ_F405). With no reply, retryable is true, which puts "Generate AI response"
    on day detail (REQ_F312). A missing key is not stored, so a keyless standard
    entry reads as generation_failed; screen 19b's copy names no cause either way.
    """
    if route == "crisis":
        return Display(
            kind="crisis",
            body=llm_response,
            hotlines=CRISIS_HOTLINES,
            retryable=llm_response is None,
        )

    heightened = route == "heightened"

    if llm_response is not None:
        return Display(
            kind="response_gentle" if heightened else "response", body=llm_response
        )

    if route is None:
        # The classifier failed, so the entry was never routed (REQ_F311).
        return Display(kind="classification_unavailable", retryable=True)

    return Display(
        kind="supportive_fallback" if heightened else "generation_failed",
        retryable=True,
    )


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
        reminder_config=row["reminder_config"] or REMINDERS_OFF,
        has_api_key=row["encrypted_api_key"] is not None,
    )


@app.patch("/profile")
def patch_profile(
    body: ProfileUpdate, user: CurrentUser = Depends(get_current_user)
) -> Profile:
    """Save onboarding step 2 and later edits (REQ_F106, REQ_F107). Creates the row on the first save.

    An update first, and an insert only if there was no row to update. An
    upsert cannot do this: Postgres checks the NOT NULL columns of the row it
    would insert before it finds the existing one, so a save of only the
    reminders fails on the missing name. The first save must include a name
    (422 otherwise), which onboarding's profile step always sends.
    """
    changes = body.model_dump(exclude_unset=True)

    with user_db(user.token) as db:
        if changes:
            updated = (
                db.table("profiles").update(changes).eq("user_id", user.id).execute()
            )
            if not updated.data:
                if not changes.get("name"):
                    raise HTTPException(
                        status_code=422, detail="A new profile needs a name."
                    )
                db.table("profiles").insert({**changes, "user_id": user.id}).execute()
                seed_starter_quotes(db, user)

    return get_profile(user)


def seed_starter_quotes(db, user: CurrentUser) -> None:
    """Give a new profile the five starter quotes, as the user's own rows (CP-71).

    Each is a millionth of a second later than the one before, so they list
    in this order. A failure here is logged, not raised: the profile is
    already saved, and quotes are not needed to use Meadow.
    """
    start = clock.now()
    rows = []
    for index, text in enumerate(STARTER_QUOTES):
        added = start + timedelta(microseconds=index)
        rows.append({"user_id": user.id, "quote_text": text, "created_at": added.isoformat()})
    try:
        db.table("quotes").insert(rows).execute()
    except Exception:
        log.exception("Starter quotes were not added")


@app.put("/profile/api-key")
def put_api_key(
    body: ApiKeyIn, user: CurrentUser = Depends(get_current_user)
) -> ApiKeyStatus:
    """Store the user's own key, encrypted before it is written (LLM-9, NF002). Replaces any key already stored.

    Checked here rather than by a Pydantic validator, because a validation
    error would echo the submitted key back in its response. The key is not
    tried against the provider: a wrong key shows up as a failed AI response, which
    the check-in already handles (REQ_F310). 404 if there is no profile yet.
    """
    key = body.api_key.strip()
    if not key or len(key) > MAX_API_KEY_LENGTH or any(c.isspace() for c in key):
        raise HTTPException(status_code=422, detail="That doesn't look like an API key.")

    with user_db(user.token) as db:
        updated = (
            db.table("profiles")
            .update({"encrypted_api_key": encrypt_key(key)})
            .eq("user_id", user.id)
            .execute()
        )

    # The updated row comes back (with the encrypted value, which is not sent on)
    if not updated.data:
        raise HTTPException(status_code=404, detail="No profile yet.")

    return ApiKeyStatus(has_api_key=True)


@app.delete("/profile/api-key")
def delete_api_key(user: CurrentUser = Depends(get_current_user)) -> ApiKeyStatus:
    """Remove the stored key. Check-ins then take the no-key paths (REQ_F405). 404 if there is no profile yet."""
    with user_db(user.token) as db:
        updated = (
            db.table("profiles")
            .update({"encrypted_api_key": None})
            .eq("user_id", user.id)
            .execute()
        )

    if not updated.data:
        raise HTTPException(status_code=404, detail="No profile yet.")

    return ApiKeyStatus(has_api_key=False)


@app.delete("/account", status_code=204)
def delete_account(user: CurrentUser = Depends(get_current_user)) -> Response:
    """Delete the account and everything in it, for good (§3.3.9).

    The one use of the secret key (NF002): removing the sign-in account needs
    admin rights the user's own token does not have. Every table hangs off
    the profile with ON DELETE CASCADE, and the profile off the sign-in
    account, so this one call removes the profile, every check-in and AI
    response, every memory, every DASS-21 result and every custom quote.
    The user id comes from the checked token, never from the request, so
    nobody can delete another account. 502 if Supabase refuses or cannot be
    reached: nothing has been deleted, and the app keeps the user signed in.
    """
    try:
        admin = admin_auth()
        admin.delete_user(user.id)
    except Exception:
        log.exception("Account deletion failed")
        raise HTTPException(status_code=502, detail="The account could not be deleted.")

    return Response(status_code=204)


@app.post("/check-ins")
def create_check_in(
    body: CheckInCreate,
    background_tasks: BackgroundTasks,
    user: CurrentUser = Depends(get_current_user),
) -> CheckInResult:
    """Save a check-in and run the pipeline (REQ_F202 to REQ_F206, REQ_F309).

    One check-in per Malaysian day: if today already has one, 409 and nothing
    is saved. Deleting today's entry reopens the day. A retry of a saved entry
    goes through POST /check-ins/{id}/retry and is never limited.
    """
    with user_db(user.token) as db:
        if todays_check_in_id(db, user.id) is not None:
            raise HTTPException(status_code=409, detail="Already checked in today.")

        response = (
            db.table("check_ins")
            .insert({**body.model_dump(), "user_id": user.id})
            .execute()
        )

    row = response.data[0]
    return run_pipeline(row, body, background_tasks, user)


def run_pipeline(
    row: dict,
    body: CheckInCreate,
    background_tasks: BackgroundTasks,
    user: CurrentUser,
) -> CheckInResult:
    """Classify, route, write the AI response and schedule the memory update, for an entry already saved.

    Shared by POST /check-ins and the retry, so a retry is exactly a live check-in
    from the top, never a patch on a partial result (REQ_F312).
    """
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
        db.table("check_ins").update(
            {
                "classification_label": decision.top_label,
                "class_probabilities": probabilities,
                "distress_score": decision.distress_score,
                "route": decision.path,
            }
        ).eq("id", row["id"]).execute()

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

    result = generate_reply(api_key, prompt, message)
    reply = result.text
    heightened = decision.path == "heightened"

    if reply is None:
        # REQ_F310: fixed supportive message on heightened, a plain error on standard.
        # Nothing is invented on either. A busy provider gets its own standard
        # screen, with no immediate retry (CP-79); heightened keeps support first.
        if heightened:
            kind = "supportive_fallback"
        elif result.busy:
            kind = "provider_busy"
        else:
            kind = "generation_failed"

        return CheckInResult(
            check_in_id=row["id"],
            created_at=row["created_at"],
            outcome="no_response",
            display=Display(kind=kind, retryable=True),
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


@app.get("/check-ins")
def list_check_ins(
    start: date | None = Query(default=None, alias="from"),
    end: date | None = Query(default=None, alias="to"),
    user: CurrentUser = Depends(get_current_user),
) -> list[CheckInSummary]:
    """The user's check-ins, newest first, for the calendar and Stats (F006, REQ_F002).

    `from` and `to` are Malaysian calendar days, both included, so a month on the
    calendar is ?from=2026-11-01&to=2026-11-30. Either can be left out.
    """
    with user_db(user.token) as db:
        query = (
            db.table("check_ins").select(SUMMARY_COLUMNS).eq("user_id", user.id)
        )
        if start is not None:
            # Midnight in Malaysia, not UTC: 00:00 to 07:59 belongs to that day.
            query = query.gte("created_at", datetime.combine(start, time(), MALAYSIA).isoformat())
        if end is not None:
            next_day = end + timedelta(days=1)
            query = query.lt("created_at", datetime.combine(next_day, time(), MALAYSIA).isoformat())
        response = query.order("created_at", desc=True).execute()

    summaries = []
    for row in response.data:
        summaries.append(
            CheckInSummary(
                id=row["id"],
                created_at=row["created_at"],
                mood=row["mood"],
                sleep_quality=row["sleep_quality"],
                anxiety=row["anxiety"],
                social_connectedness=row["social_connectedness"],
                has_response=row["llm_response"] is not None,
            )
        )
    return summaries


# Declared before /check-ins/{check_in_id}, or "today" would be read as an id.
@app.get("/check-ins/today")
def get_todays_check_in(user: CurrentUser = Depends(get_current_user)) -> TodayCheckIn:
    """Whether the user has checked in today (Malaysian day), for Home and the centre button.

    One check-in per day: Home swaps its check-in card for a line, and the centre
    button opens this entry instead of a new check-in. Only the id is sent.
    """
    with user_db(user.token) as db:
        return TodayCheckIn(id=todays_check_in_id(db, user.id))


@app.get("/check-ins/{check_in_id}")
def get_check_in(
    check_in_id: UUID, user: CurrentUser = Depends(get_current_user)
) -> CheckInDetail:
    """One past entry for day detail (F006). Read-only: past entries are never edited.

    404 if it does not exist or belongs to someone else; row-level security
    makes the two look the same (REQ_F002).
    """
    with user_db(user.token) as db:
        response = (
            db.table("check_ins")
            .select(DETAIL_COLUMNS)
            .eq("id", str(check_in_id))
            .eq("user_id", user.id)
            .execute()
        )

    if not response.data:
        raise HTTPException(status_code=404, detail="Check-in not found.")

    row = response.data[0]
    return CheckInDetail(
        id=row["id"],
        created_at=row["created_at"],
        mood=row["mood"],
        sleep_quality=row["sleep_quality"],
        anxiety=row["anxiety"],
        social_connectedness=row["social_connectedness"],
        journal_text=row["journal_text"],
        display=stored_display(row["route"], row["llm_response"]),
    )


@app.post("/check-ins/{check_in_id}/retry")
def retry_check_in(
    check_in_id: UUID,
    background_tasks: BackgroundTasks,
    user: CurrentUser = Depends(get_current_user),
) -> CheckInResult:
    """Run the full pipeline again for a saved entry with no AI response (REQ_F312).

    The stored ratings and journal go through classify, route and generate exactly
    as on the day, so the route is decided fresh and can come back as crisis. The
    memory update is scheduled as on a live check-in. 404 if the entry is missing
    or someone else's, 409 if it already has a response: responses are never
    regenerated.
    """
    with user_db(user.token) as db:
        response = (
            db.table("check_ins")
            .select(
                "id, created_at, mood, sleep_quality, anxiety, social_connectedness, "
                "journal_text, template_used, llm_response"
            )
            .eq("id", str(check_in_id))
            .eq("user_id", user.id)
            .execute()
        )

    if not response.data:
        raise HTTPException(status_code=404, detail="Check-in not found.")

    row = response.data[0]
    if row["llm_response"] is not None:
        raise HTTPException(status_code=409, detail="This entry already has an AI response.")

    entry = CheckInCreate(
        mood=row["mood"],
        sleep_quality=row["sleep_quality"],
        anxiety=row["anxiety"],
        social_connectedness=row["social_connectedness"],
        journal_text=row["journal_text"],
        template_used=row["template_used"],
    )
    return run_pipeline(row, entry, background_tasks, user)


@app.delete("/check-ins/{check_in_id}", status_code=204)
def delete_check_in(
    check_in_id: UUID, user: CurrentUser = Depends(get_current_user)
) -> Response:
    """Delete one entry for good: ratings, journal and AI response (§3.3.8, REQ_F002).

    Facts the memory update already took from it stay in memory, where the user
    can delete them separately. 404 if the entry is missing or someone else's.
    """
    with user_db(user.token) as db:
        response = (
            db.table("check_ins")
            .delete()
            .eq("id", str(check_in_id))
            .eq("user_id", user.id)
            .execute()
        )

    # The deleted rows come back, so none means there was nothing of theirs to delete.
    if not response.data:
        raise HTTPException(status_code=404, detail="Check-in not found.")

    return Response(status_code=204)


@app.get("/memories")
def list_memories(user: CurrentUser = Depends(get_current_user)) -> list[Memory]:
    """Every stored fact, active and historical, newest first by when it was written (REQ_F501).

    The app splits the two tabs itself. Identity fields are not memories and
    never come back here (REQ_F504).
    """
    with user_db(user.token) as db:
        response = (
            db.table("memories")
            .select(MEMORY_COLUMNS)
            .eq("user_id", user.id)
            .order("created_at", desc=True)
            .execute()
        )

    return [Memory.model_validate(row) for row in response.data]


def change_memory(
    user: CurrentUser, memory_id: UUID, status: str, changes: dict
) -> Memory:
    """Apply `changes` to one of the user's facts, only if it currently has `status`.

    The status filter is what makes edit and archive work only on active facts,
    and restore only on historical ones. 404 if no row matched: missing, someone
    else's (row-level security hides it), or on the other tab.
    """
    with user_db(user.token) as db:
        response = (
            db.table("memories")
            .update(changes)
            .eq("id", str(memory_id))
            .eq("user_id", user.id)
            .eq("status", status)
            .execute()
        )

    # The updated rows come back, so none means nothing matched.
    if not response.data:
        raise HTTPException(status_code=404, detail="Memory not found.")

    return Memory.model_validate(response.data[0])


@app.patch("/memories/{memory_id}")
def edit_memory(
    memory_id: UUID, body: MemoryUpdate, user: CurrentUser = Depends(get_current_user)
) -> Memory:
    """Edit an active fact's text or category (REQ_F502). The user is the only party who rewrites a fact (MEM-4).

    The edit moves updated_at, so the fact counts as just confirmed for the
    50-fact ceiling and the 60-day rule (CP-48). It also clears expires_on:
    the backend cannot read a new date out of edited text, so the fact follows
    the 60-day rule from now (MEM-10; Dylan, 1 December 2026). A durable fact
    cannot carry a date anyway.
    """
    changes = body.model_dump(exclude_none=True)
    if not changes:
        raise HTTPException(status_code=422, detail="Nothing to change.")

    return change_memory(
        user,
        memory_id,
        "active",
        {**changes, "updated_at": clock.now().isoformat(), "expires_on": None},
    )


@app.post("/memories/{memory_id}/archive")
def archive_memory(
    memory_id: UUID, user: CurrentUser = Depends(get_current_user)
) -> Memory:
    """Move an active fact to Historical, chosen by the user (CP-53, REQ_F505).

    Only the status changes. updated_at stays as it was, as on the automatic
    archive (CP-48), and the fact can be restored.
    """
    return change_memory(user, memory_id, "active", {"status": "historical"})


@app.post("/memories/{memory_id}/restore")
def restore_memory(
    memory_id: UUID, user: CurrentUser = Depends(get_current_user)
) -> Memory:
    """Bring a historical fact back to Active (REQ_F505).

    Moves updated_at, as an edit does (CP-48), and clears expires_on, so a
    restored fact whose date has passed is not archived again by the next
    check-in. It follows the 60-day rule from now instead (MEM-10; Dylan,
    1 December 2026). Above 50 active facts, the next memory update archives
    the least recently updated as usual (MEM-9).
    """
    return change_memory(
        user,
        memory_id,
        "historical",
        {"status": "active", "updated_at": clock.now().isoformat(), "expires_on": None},
    )


@app.delete("/memories/{memory_id}", status_code=204)
def delete_memory(
    memory_id: UUID, user: CurrentUser = Depends(get_current_user)
) -> Response:
    """Delete a historical fact for good (CP-53). The app asks first (REQ_F503).

    Active facts are archived first, never deleted, so they are not matched
    here; the delete policy in the database enforces the same rule. 404 if the
    fact is missing, someone else's or still active.
    """
    with user_db(user.token) as db:
        response = (
            db.table("memories")
            .delete()
            .eq("id", str(memory_id))
            .eq("user_id", user.id)
            .eq("status", "historical")
            .execute()
        )

    if not response.data:
        raise HTTPException(status_code=404, detail="Memory not found.")

    return Response(status_code=204)


# ---------------------------------------------------------------------------
# DASS-21 (F007, DASS-1 to DASS-9). Structurally separate from the check-in
# pipeline: never classified, never routed, and never written to memory.
# ---------------------------------------------------------------------------

DassBand = Literal["normal", "mild", "moderate", "severe", "extremely_severe"]


class DassAnswers(BaseModel):
    """The 21 answers, in question order, 0 to 3 each (DASS-2)."""

    answers: list[Annotated[int, Field(ge=0, le=3)]] = Field(min_length=21, max_length=21)


class DassSubscale(BaseModel):
    score: int  # doubled, 0 to 42
    band: DassBand


class DassSummary(BaseModel):
    """One result in the history on Stats (DASS-10)."""

    id: str
    created_at: datetime
    depression: DassSubscale
    anxiety: DassSubscale
    stress: DassSubscale


class DassResult(DassSummary):
    """One result for screen 27, with its AI response (DASS-5, DASS-6, DASS-7)."""

    ai_response: str | None
    ai_status: Literal["complete", "no_api_key", "generation_failed"]
    show_support: bool


DASS_COLUMNS = "id, created_at, depression_score, anxiety_score, stress_score, ai_response"


def stored_raw(row: dict) -> dict[str, int]:
    """The three raw sums as stored, keyed by subscale."""
    return {
        "depression": row["depression_score"],
        "anxiety": row["anxiety_score"],
        "stress": row["stress_score"],
    }


def dass_summary(row: dict) -> DassSummary:
    scores = scored(stored_raw(row))
    return DassSummary(id=row["id"], created_at=row["created_at"], **scores)


def dass_result(row: dict, ai_status: str) -> DassResult:
    scores = scored(stored_raw(row))
    return DassResult(
        id=row["id"],
        created_at=row["created_at"],
        **scores,
        ai_response=row["ai_response"],
        ai_status=ai_status,
        show_support=show_support(scores),
    )


def previous_dass(user: CurrentUser, before: str) -> dict | None:
    """The user's result taken just before `before`, or None on a first check."""
    with user_db(user.token) as db:
        response = (
            db.table("dass21_results")
            .select(DASS_COLUMNS)
            .eq("user_id", user.id)
            .lt("created_at", before)
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
    if not response.data:
        return None
    return response.data[0]


def write_dass_response(row: dict, user: CurrentUser) -> DassResult:
    """Steps 2 to 6 of POST /dass21 for a saved result, shared with the retry.

    With no key, the result is returned as it is (no_api_key). Otherwise the
    comparison with the previous result is worked out in code, memory is read
    through the check-in's read path (REQ_F306), and one AI response is
    written. A failed call stores nothing and invents nothing
    (generation_failed). No memory update ever runs: a band must never
    become a stored fact (DASS-4, DASS-5).
    """
    api_key = get_api_key(user)
    if not api_key:
        return dass_result(row, "no_api_key")

    scores = scored(stored_raw(row))
    taken_on = malaysia_date(row["created_at"])

    previous_row = previous_dass(user, row["created_at"])
    previous = None
    previous_on = None
    if previous_row is not None:
        previous = scored(stored_raw(previous_row))
        previous_on = malaysia_date(previous_row["created_at"])

    message = dass21_message(scores, taken_on, previous, previous_on, load_memory_block(user))
    reply = generate(api_key, DASS21_SYSTEM, message)
    if reply is None:
        return dass_result(row, "generation_failed")

    with user_db(user.token) as db:
        db.table("dass21_results").update({"ai_response": reply}).eq(
            "id", row["id"]
        ).execute()

    return dass_result({**row, "ai_response": reply}, "complete")


@app.post("/dass21")
def create_dass(body: DassAnswers, user: CurrentUser = Depends(get_current_user)) -> DassResult:
    """Score and save a completed DASS-21, then write its AI response (DASS-3, DASS-5).

    The three raw sums are saved first, so the result exists whatever
    happens next. Never touches the classifier or the router (DASS-1).
    """
    raw = raw_scores(body.answers)

    with user_db(user.token) as db:
        response = (
            db.table("dass21_results")
            .insert(
                {
                    "user_id": user.id,
                    "depression_score": raw["depression"],
                    "anxiety_score": raw["anxiety"],
                    "stress_score": raw["stress"],
                }
            )
            .execute()
        )

    row = response.data[0]
    return write_dass_response(row, user)


@app.get("/dass21")
def list_dass(user: CurrentUser = Depends(get_current_user)) -> list[DassSummary]:
    """The user's DASS-21 results, newest first, for Stats and More (DASS-10)."""
    with user_db(user.token) as db:
        response = (
            db.table("dass21_results")
            .select(DASS_COLUMNS)
            .eq("user_id", user.id)
            .order("created_at", desc=True)
            .execute()
        )

    summaries = []
    for row in response.data:
        summaries.append(dass_summary(row))
    return summaries


@app.get("/dass21/{result_id}")
def get_dass(result_id: UUID, user: CurrentUser = Depends(get_current_user)) -> DassResult:
    """One result for screen 27 (DASS-6). 404 if missing or someone else's (REQ_F002).

    With no AI response, the status says why for the screen's copy: no key
    stored now, or a call that failed (retryable either way).
    """
    with user_db(user.token) as db:
        response = (
            db.table("dass21_results")
            .select(DASS_COLUMNS)
            .eq("id", str(result_id))
            .eq("user_id", user.id)
            .execute()
        )

    if not response.data:
        raise HTTPException(status_code=404, detail="Result not found.")

    row = response.data[0]
    if row["ai_response"] is not None:
        return dass_result(row, "complete")
    if get_api_key(user) is None:
        return dass_result(row, "no_api_key")
    return dass_result(row, "generation_failed")


@app.post("/dass21/{result_id}/retry")
def retry_dass(result_id: UUID, user: CurrentUser = Depends(get_current_user)) -> DassResult:
    """Write the missing AI response for a saved result (DASS-6).

    404 if missing or someone else's, 409 if it already has a response:
    responses are never regenerated, as on check-ins.
    """
    with user_db(user.token) as db:
        response = (
            db.table("dass21_results")
            .select(DASS_COLUMNS)
            .eq("id", str(result_id))
            .eq("user_id", user.id)
            .execute()
        )

    if not response.data:
        raise HTTPException(status_code=404, detail="Result not found.")

    row = response.data[0]
    if row["ai_response"] is not None:
        raise HTTPException(status_code=409, detail="This result already has an AI response.")

    return write_dass_response(row, user)


# ---------------------------------------------------------------------------
# Quotes (PR-9, PR-10, CP-71): the user's own, which start as the five
# starter quotes. The quote of the day is picked in the app from the date.
# ---------------------------------------------------------------------------

MAX_QUOTE_LENGTH = 300


class Quote(BaseModel):
    id: str
    quote_text: str


class QuoteIn(BaseModel):
    quote_text: str

    @field_validator("quote_text")
    @classmethod
    def not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("A quote cannot be empty.")
        if len(value) > MAX_QUOTE_LENGTH:
            raise ValueError(f"A quote can be at most {MAX_QUOTE_LENGTH} characters.")
        return value


@app.get("/quotes")
def list_quotes(user: CurrentUser = Depends(get_current_user)) -> list[Quote]:
    """The user's quotes, in the order they were added (PR-9)."""
    with user_db(user.token) as db:
        response = (
            db.table("quotes")
            .select("id, quote_text")
            .eq("user_id", user.id)
            .order("created_at")
            .execute()
        )

    quotes = []
    for row in response.data:
        quotes.append(Quote.model_validate(row))
    return quotes


@app.post("/quotes")
def add_quote(body: QuoteIn, user: CurrentUser = Depends(get_current_user)) -> Quote:
    """Add a quote, from Reminders (PR-10)."""
    with user_db(user.token) as db:
        response = (
            db.table("quotes")
            .insert({"user_id": user.id, "quote_text": body.quote_text})
            .execute()
        )
    return Quote.model_validate(response.data[0])


@app.patch("/quotes/{quote_id}")
def edit_quote(
    quote_id: UUID, body: QuoteIn, user: CurrentUser = Depends(get_current_user)
) -> Quote:
    """Edit a quote in place, a starter quote included (PR-10). 404 if missing or someone else's (REQ_F002)."""
    with user_db(user.token) as db:
        response = (
            db.table("quotes")
            .update({"quote_text": body.quote_text})
            .eq("id", str(quote_id))
            .eq("user_id", user.id)
            .execute()
        )

    if not response.data:
        raise HTTPException(status_code=404, detail="Quote not found.")
    return Quote.model_validate(response.data[0])


@app.delete("/quotes/{quote_id}", status_code=204)
def delete_quote(quote_id: UUID, user: CurrentUser = Depends(get_current_user)) -> Response:
    """Remove a quote, a starter quote included (PR-10). 404 if missing or someone else's."""
    with user_db(user.token) as db:
        response = (
            db.table("quotes")
            .delete()
            .eq("id", str(quote_id))
            .eq("user_id", user.id)
            .execute()
        )

    if not response.data:
        raise HTTPException(status_code=404, detail="Quote not found.")
    return Response(status_code=204)
