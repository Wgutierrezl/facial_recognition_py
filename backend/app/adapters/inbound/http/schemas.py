"""Request and response models of the HTTP API (public contract)."""

from __future__ import annotations

from datetime import date, time

from pydantic import BaseModel, ConfigDict


class _Model(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class RoleCreated(_Model):
    name: str


class RoleUpdate(_Model):
    role_id: int


class RoleResponse(_Model):
    id: int
    name: str


class AreaCreated(_Model):
    name: str


class AreaResponse(_Model):
    id: int
    name: str


class PlaceCreated(_Model):
    name: str
    latitude: str
    longitude: str
    radius_meters: int


class PlaceResponse(_Model):
    id: int
    name: str
    latitude: str
    longitude: str
    radius_meters: int


class UserResponse(_Model):
    user_id: str
    name: str
    email: str
    role: RoleResponse
    area: AreaResponse
    place: PlaceResponse
    face_id: str


class UserLogin(BaseModel):
    email: str
    password: str


class SessionData(BaseModel):
    user_id: str
    name: str
    rol: str
    token: str


class AttendanceResponse(_Model):
    id: int
    user: UserResponse
    place: PlaceResponse
    work_date: date
    entry_time: time
    exit_time: time | None
    total_hours: float | None
    face_verified: str


class AttendanceFilterRequest(BaseModel):
    user_id: str | None = None
    place_id: int | None = None
    area_id: int | None = None
    start_date: date | None = None
    end_date: date | None = None
