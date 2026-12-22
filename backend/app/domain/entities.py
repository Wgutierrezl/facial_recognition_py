"""Domain entities. Plain dataclasses: no framework, ORM or cloud SDK imports."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, time


@dataclass(frozen=True)
class Role:
    id: int | None
    name: str


@dataclass(frozen=True)
class Area:
    id: int | None
    name: str


@dataclass(frozen=True)
class Place:
    id: int | None
    name: str
    latitude: str
    longitude: str
    radius_meters: int = 50


@dataclass(frozen=True)
class User:
    user_id: str
    name: str
    email: str
    password_hash: str | None
    role_id: int | None
    area_id: int | None
    place_id: int | None
    face_id: str
    role: Role | None = None
    area: Area | None = None
    place: Place | None = None


@dataclass(frozen=True)
class Attendance:
    id: int | None
    user_id: str
    place_id: int
    work_date: date
    entry_time: time
    exit_time: time | None = None
    total_hours: float | None = None
    # Stores the face id returned by the recognizer when the entrance was verified.
    face_verified: str = "yes"
    user: User | None = None
    place: Place | None = None


# Clock formats the organization can show times in.
TIME_FORMAT_12H = "12h"
TIME_FORMAT_24H = "24h"
TIME_FORMATS = (TIME_FORMAT_12H, TIME_FORMAT_24H)


@dataclass(frozen=True)
class OrganizationSettings:
    """Settings chosen by an admin that apply to every user."""

    time_format: str = TIME_FORMAT_24H

    def __post_init__(self) -> None:
        if self.time_format not in TIME_FORMATS:
            raise ValueError(
                f"time_format must be one of {', '.join(TIME_FORMATS)}, got {self.time_format!r}"
            )
