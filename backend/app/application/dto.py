"""Data carried across the application boundary (commands, queries, read models)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, time


@dataclass(frozen=True)
class RegisterUserCommand:
    name: str
    email: str
    password: str
    role_id: int
    area_id: int
    place_id: int
    image: bytes
    extra_images: tuple[bytes, ...] = ()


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
