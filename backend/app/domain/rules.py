"""Pure business rules."""

from __future__ import annotations

from datetime import date, datetime, time

from app.domain.entities import Attendance
from app.domain.errors import EntranceAlreadyRegisteredError, TooManyEnrollmentPhotosError

# Role names the application relies on. Public registration always grants
# EMPLOYEE_ROLE; only the bootstrap command creates ADMIN_ROLE users.
ADMIN_ROLE = "admin"
EMPLOYEE_ROLE = "employee"

# Extra photos a user may enroll besides the main one (3 photos in total).
MAX_EXTRA_ENROLLMENT_PHOTOS = 2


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


def ensure_enrollment_photo_limit(extra_photo_count: int) -> None:
    """A user enrolls with one main photo plus at most MAX_EXTRA_ENROLLMENT_PHOTOS extras."""
    if extra_photo_count > MAX_EXTRA_ENROLLMENT_PHOTOS:
        raise TooManyEnrollmentPhotosError(MAX_EXTRA_ENROLLMENT_PHOTOS)
