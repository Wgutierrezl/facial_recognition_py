"""Request and response models of the HTTP API (public contract).

Examples here are what Swagger UI (/docs) shows and pre-fills.
"""

from __future__ import annotations

from datetime import date, time
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

USER_ID_EXAMPLE = "3f6c2a9e-8d1b-4c57-9e0a-2b7d5f14c8aa"


class _Model(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class RoleCreate(_Model):
    name: str = Field(examples=["supervisor"])


class RoleUpdate(_Model):
    role_id: int = Field(description="Id of the new role (see GET /api/roles).", examples=[1])


class RoleResponse(_Model):
    id: int = Field(examples=[2])
    name: str = Field(examples=["employee"])


class AreaCreate(_Model):
    name: str = Field(examples=["Engineering"])


class AreaResponse(_Model):
    id: int = Field(examples=[1])
    name: str = Field(examples=["Engineering"])


class PlaceCreate(_Model):
    name: str = Field(examples=["Main office"])
    latitude: str = Field(examples=["6.2442"])
    longitude: str = Field(examples=["-75.5812"])
    radius_meters: int = Field(
        description="Radius around the coordinates where check-ins are expected.",
        examples=[100],
    )


class PlaceResponse(PlaceCreate):
    id: int = Field(examples=[1])


class UserResponse(_Model):
    user_id: str = Field(examples=[USER_ID_EXAMPLE])
    name: str = Field(examples=["Ana Gomez"])
    email: str = Field(examples=["ana@example.com"])
    role: RoleResponse
    area: AreaResponse
    place: PlaceResponse
    face_id: str = Field(
        description="Id of the face in the face gallery.",
        examples=["b1e0c7d4-5a2f-4f8e-9c3d-7a6b5e4d3c2b"],
    )


class LoginRequest(BaseModel):
    email: str = Field(examples=["ana@example.com"])
    password: str = Field(examples=["a-strong-password"])


class SessionResponse(BaseModel):
    user_id: str = Field(examples=[USER_ID_EXAMPLE])
    name: str = Field(examples=["Ana Gomez"])
    role: str = Field(examples=["employee"])
    token: str = Field(
        description="JWT to send as `Authorization: Bearer <token>`.",
        examples=["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."],
    )


class AttendanceResponse(_Model):
    id: int = Field(examples=[42])
    user: UserResponse
    place: PlaceResponse
    work_date: date = Field(examples=["2026-12-21"])
    entry_time: time = Field(examples=["08:01:12"])
    exit_time: time | None = Field(
        description="Null while the check-in is still open.", examples=["17:30:05"]
    )
    total_hours: float | None = Field(
        description="Hours between check-in and check-out; 0 while open.", examples=[9.48]
    )
    face_verified: str = Field(
        description="Id of the face that was verified at check-in.",
        examples=["b1e0c7d4-5a2f-4f8e-9c3d-7a6b5e4d3c2b"],
    )


class SettingsUpdate(BaseModel):
    time_format: Literal["12h", "24h"] = Field(
        description="How every user sees times: `12h` (2:30 PM) or `24h` (14:30).",
        examples=["12h"],
    )


class SettingsResponse(_Model):
    time_format: Literal["12h", "24h"] = Field(
        description="How every user sees times: `12h` (2:30 PM) or `24h` (14:30).",
        examples=["24h"],
    )


class HealthResponse(BaseModel):
    status: str = Field(examples=["ok"])
