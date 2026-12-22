"""Data carried across the application boundary (commands, queries, read models)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, time

from app.domain.rules import EMPLOYEE_ROLE

# Media type stored with a registration photo when the upload does not say.
DEFAULT_PHOTO_CONTENT_TYPE = "image/jpeg"


@dataclass(frozen=True)
class RegisterUserCommand:
    name: str
    email: str
    password: str
    area_id: int
    place_id: int
    image: bytes
    extra_images: tuple[bytes, ...] = ()
    role_name: str = EMPLOYEE_ROLE
    image_content_type: str = DEFAULT_PHOTO_CONTENT_TYPE


@dataclass(frozen=True)
class StoredPhoto:
    """A user's registration photo, as uploaded."""

    image: bytes
    content_type: str


@dataclass(frozen=True)
class SessionInfo:
    user_id: str
    name: str
    role: str
    token: str


@dataclass(frozen=True)
class AttendanceFilter:
    user_id: str | None = None
    place_id: int | None = None
    area_id: int | None = None
    start_date: date | None = None
    end_date: date | None = None


@dataclass(frozen=True)
class ReportRow:
    user_name: str
    place_name: str
    area_name: str
    work_date: date
    entry_time: time
    exit_time: time | None
    total_hours: float | None


@dataclass(frozen=True)
class BootstrapAdminCommand:
    """First admin of a fresh installation, with the catalog entries it needs."""

    name: str
    email: str
    password: str
    image: bytes
    area_name: str
    place_name: str
    latitude: str
    longitude: str
    radius_meters: int
