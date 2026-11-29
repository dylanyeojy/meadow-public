"""Dates in Malaysia time, where Meadow's users are."""

from datetime import date, datetime, timedelta, timezone

MALAYSIA = timezone(timedelta(hours=8))  # no daylight saving, so a fixed offset is exact


def now() -> datetime:
    return datetime.now(timezone.utc)


def malaysia_date(moment: datetime | str) -> date:
    """The calendar day in Malaysia of a moment, given as a datetime or an ISO string from Supabase."""
    if isinstance(moment, str):
        moment = datetime.fromisoformat(moment)
    return moment.astimezone(MALAYSIA).date()
