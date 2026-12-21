"""Translation between ORM rows and domain entities."""

from __future__ import annotations

from app.adapters.outbound.sqlalchemy.models import (
    AreaModel,
    AttendanceModel,
    PlaceModel,
    RoleModel,
    UserModel,
)
from app.domain.entities import Area, Attendance, Place, Role, User


def role_to_domain(row: RoleModel | None) -> Role | None:
    return Role(id=row.id, name=row.name) if row else None


def area_to_domain(row: AreaModel | None) -> Area | None:
    return Area(id=row.id, name=row.name) if row else None


def place_to_domain(row: PlaceModel | None) -> Place | None:
    if row is None:
        return None
    return Place(
        id=row.id,
        name=row.name,
        latitude=row.latitude,
        longitude=row.longitude,
        radius_meters=row.radius_meters,
    )


def user_to_domain(row: UserModel | None) -> User | None:
    if row is None:
        return None
    return User(
        user_id=row.user_id,
        name=row.name,
        email=row.email,
        password_hash=row.password_hash,
        role_id=row.role_id,
        area_id=row.area_id,
        place_id=row.place_id,
        face_id=row.face_id,
        role=role_to_domain(row.role),
        area=area_to_domain(row.area),
        place=place_to_domain(row.place),
    )


def attendance_to_domain(row: AttendanceModel | None) -> Attendance | None:
    if row is None:
        return None
    return Attendance(
        id=row.id,
        user_id=row.user_id,
        place_id=row.place_id,
        work_date=row.work_date,
        entry_time=row.entry_time,
        exit_time=row.exit_time,
        total_hours=row.total_hours,
        face_verified=row.face_verified,
        user=user_to_domain(row.user),
        place=place_to_domain(row.place),
    )
