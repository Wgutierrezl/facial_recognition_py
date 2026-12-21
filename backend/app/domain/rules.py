"""Pure business rules for attendance."""

from __future__ import annotations

from datetime import date, datetime, time

from app.domain.entities import Attendance
from app.domain.errors import EntranceAlreadyRegisteredError


def worked_hours(entry_time: time, exit_time: time) -> float:
    """Hours between entry and exit on the same day, rounded to 2 decimals.

    Both times are combined with the same date, so a shift crossing midnight
    yields a negative value (legacy behavior, kept on purpose).
    """
    anchor = date.min
    delta = datetime.combine(anchor, exit_time) - datetime.combine(anchor, entry_time)
    return round(delta.total_seconds() / 3600, 2)


def ensure_no_entrance_today(existing: Attendance | None) -> None:
    """A user may register only one entrance per work day."""
    if existing is not None and existing.entry_time:
        raise EntranceAlreadyRegisteredError(existing.entry_time)
