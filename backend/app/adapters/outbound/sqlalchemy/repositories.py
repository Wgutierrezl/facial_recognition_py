"""SQLAlchemy implementations of the repository ports.

Each write commits immediately, as the legacy repositories did.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import date

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.adapters.outbound.sqlalchemy import mappers
from app.adapters.outbound.sqlalchemy.models import (
    AppSettingModel,
    AreaModel,
    AttendanceModel,
    FaceEmbeddingModel,
    PlaceModel,
    RoleModel,
    UserModel,
)
from app.application.dto import AttendanceFilter
from app.domain.entities import Area, Attendance, OrganizationSettings, Place, Role, User
from app.domain.errors import DuplicateNameError


class _SqlAlchemyRepository:
    def __init__(self, session: Session):
        self._session = session

    def _save(self, row, name: str):
        self._session.add(row)
        try:
            self._session.commit()
        except IntegrityError as error:
            self._session.rollback()
            raise DuplicateNameError(name) from error
        self._session.refresh(row)
        return row


class SqlAlchemyRoleRepository(_SqlAlchemyRepository):
    def add(self, role: Role) -> Role:
        return mappers.role_to_domain(self._save(RoleModel(name=role.name), role.name))

    def get(self, role_id: int) -> Role | None:
        return mappers.role_to_domain(self._session.get(RoleModel, role_id))

    def list(self) -> list[Role]:
        return [mappers.role_to_domain(r) for r in self._session.query(RoleModel).all()]


class SqlAlchemyAreaRepository(_SqlAlchemyRepository):
    def add(self, area: Area) -> Area:
        return mappers.area_to_domain(self._save(AreaModel(name=area.name), area.name))

    def get(self, area_id: int) -> Area | None:
        return mappers.area_to_domain(self._session.get(AreaModel, area_id))

    def list(self) -> list[Area]:
        return [mappers.area_to_domain(r) for r in self._session.query(AreaModel).all()]


class SqlAlchemyPlaceRepository(_SqlAlchemyRepository):
    def add(self, place: Place) -> Place:
        row = PlaceModel(
            name=place.name,
            latitude=place.latitude,
            longitude=place.longitude,
            radius_meters=place.radius_meters,
        )
        return mappers.place_to_domain(self._save(row, place.name))

    def get(self, place_id: int) -> Place | None:
        return mappers.place_to_domain(self._session.get(PlaceModel, place_id))

    def list(self) -> list[Place]:
        return [mappers.place_to_domain(r) for r in self._session.query(PlaceModel).all()]


class SqlAlchemyUserRepository(_SqlAlchemyRepository):
    def _query(self):
        return self._session.query(UserModel).options(
            joinedload(UserModel.role), joinedload(UserModel.area), joinedload(UserModel.place)
        )

    def add(self, user: User) -> User:
        row = UserModel(
            user_id=user.user_id,
            name=user.name,
            email=user.email,
            password_hash=user.password_hash,
            role_id=user.role_id,
            area_id=user.area_id,
            place_id=user.place_id,
            face_id=user.face_id,
        )
        self._session.add(row)
        self._session.commit()
        self._session.refresh(row)
        return mappers.user_to_domain(row)

    def get_by_id(self, user_id: str) -> User | None:
        return mappers.user_to_domain(self._query().filter(UserModel.user_id == user_id).first())

    def get_by_email(self, email: str) -> User | None:
        return mappers.user_to_domain(self._query().filter(UserModel.email == email).first())

    def get_by_face_id(self, face_id: str) -> User | None:
        return mappers.user_to_domain(self._query().filter(UserModel.face_id == face_id).first())

    def list(self) -> list[User]:
        return [mappers.user_to_domain(r) for r in self._query().all()]

    def update_role(self, user_id: str, role_id: int) -> User:
        row = self._session.query(UserModel).filter(UserModel.user_id == user_id).one()
        row.role_id = role_id
        self._session.commit()
        return self.get_by_id(user_id)


class SqlAlchemyAttendanceRepository(_SqlAlchemyRepository):
    def _query(self):
        return self._session.query(AttendanceModel).options(
            joinedload(AttendanceModel.user).joinedload(UserModel.area),
            joinedload(AttendanceModel.user).joinedload(UserModel.role),
            joinedload(AttendanceModel.user).joinedload(UserModel.place),
            joinedload(AttendanceModel.place),
        )

    def _get_row(self, attendance_id: int) -> AttendanceModel:
        return self._query().filter(AttendanceModel.id == attendance_id).one()

    def add(self, attendance: Attendance) -> Attendance:
        row = AttendanceModel(
            user_id=attendance.user_id,
            place_id=attendance.place_id,
            work_date=attendance.work_date,
            entry_time=attendance.entry_time,
            exit_time=attendance.exit_time,
            total_hours=attendance.total_hours,
            face_verified=attendance.face_verified,
        )
        self._session.add(row)
        self._session.commit()
        return mappers.attendance_to_domain(self._get_row(row.id))

    def update(self, attendance: Attendance) -> Attendance:
        row = self._session.get(AttendanceModel, attendance.id)
        row.exit_time = attendance.exit_time
        row.total_hours = attendance.total_hours
        self._session.commit()
        return mappers.attendance_to_domain(self._get_row(attendance.id))

    def find_by_user_and_date(self, user_id: str, work_date: date) -> Attendance | None:
        row = (
            self._query()
            .filter(AttendanceModel.user_id == user_id, AttendanceModel.work_date == work_date)
            .first()
        )
        return mappers.attendance_to_domain(row)

    def find_open_by_user_and_date(self, user_id: str, work_date: date) -> Attendance | None:
        row = (
            self._query()
            .filter(
                AttendanceModel.user_id == user_id,
                AttendanceModel.work_date == work_date,
                AttendanceModel.exit_time.is_(None),
            )
            .first()
        )
        return mappers.attendance_to_domain(row)

    def list_by_user(self, user_id: str) -> list[Attendance]:
        rows = self._query().filter(AttendanceModel.user_id == user_id).all()
        return [mappers.attendance_to_domain(r) for r in rows]

    def search(self, criteria: AttendanceFilter) -> list[Attendance]:
        query = self._query().join(AttendanceModel.user)
        if criteria.user_id:
            query = query.filter(AttendanceModel.user_id == criteria.user_id)
        if criteria.place_id:
            query = query.filter(AttendanceModel.place_id == criteria.place_id)
        if criteria.area_id:
            query = query.filter(UserModel.area_id == criteria.area_id)
        if criteria.start_date:
            query = query.filter(AttendanceModel.work_date >= criteria.start_date)
        if criteria.end_date:
            query = query.filter(AttendanceModel.work_date <= criteria.end_date)
        return [mappers.attendance_to_domain(r) for r in query.all()]


class SqlAlchemySettingsRepository(_SqlAlchemyRepository):
    """Stores each organization setting as a key/value row in ``app_settings``."""

    _TIME_FORMAT = "time_format"

    def get(self) -> OrganizationSettings:
        row = self._session.get(AppSettingModel, self._TIME_FORMAT)
        if row is None:
            return OrganizationSettings()
        return OrganizationSettings(time_format=row.value)

    def save(self, settings: OrganizationSettings) -> OrganizationSettings:
        row = self._session.get(AppSettingModel, self._TIME_FORMAT)
        if row is None:
            self._session.add(AppSettingModel(key=self._TIME_FORMAT, value=settings.time_format))
        else:
            row.value = settings.time_format
        self._session.commit()
        return self.get()


class SqlAlchemyFaceEmbeddingStore:
    """Embedding store for the OpenCV face recognizer.

    The recognizer lives for the whole process, so the store opens one short
    session per call instead of sharing a request session.
    """

    def __init__(self, session_factory: Callable[[], Session]):
        self._session_factory = session_factory

    def add(self, face_id: str, external_id: str, embedding: bytes) -> None:
        with self._session_factory() as session:
            session.add(
                FaceEmbeddingModel(face_id=face_id, external_id=external_id, embedding=embedding)
            )
            session.commit()

    def all(self) -> list[tuple[str, bytes]]:
        with self._session_factory() as session:
            rows = session.query(FaceEmbeddingModel.face_id, FaceEmbeddingModel.embedding).all()
            return [(face_id, bytes(embedding)) for face_id, embedding in rows]

    def clear(self) -> int:
        with self._session_factory() as session:
            deleted = session.query(FaceEmbeddingModel).delete()
            session.commit()
            return deleted
