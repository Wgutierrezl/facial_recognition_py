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
