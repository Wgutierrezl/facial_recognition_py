"""In-memory fakes for every application port. No I/O, no network."""

from __future__ import annotations

import itertools
from collections.abc import Sequence
from dataclasses import replace
from datetime import date, datetime, timedelta
from io import BytesIO

from app.application.dto import AttendanceFilter, ReportRow, StoredPhoto
from app.domain.entities import Area, Attendance, OrganizationSettings, Place, Role, User
from app.domain.errors import (
    DuplicateNameError,
    EnrollmentPhotosMismatchError,
    NoFaceDetectedError,
)


class _InMemoryCatalog:
    def __init__(self):
        self.items: dict[int, object] = {}
        self._ids = itertools.count(1)

    def add(self, item):
        if any(existing.name == item.name for existing in self.items.values()):
            raise DuplicateNameError(item.name)
        saved = replace(item, id=next(self._ids))
        self.items[saved.id] = saved
        return saved

    def get(self, item_id):
        return self.items.get(item_id)

    def list(self):
        return list(self.items.values())


class InMemoryRoleRepository(_InMemoryCatalog):
    pass


class InMemoryAreaRepository(_InMemoryCatalog):
    pass


class InMemoryPlaceRepository(_InMemoryCatalog):
    pass


class InMemoryUserRepository:
    def __init__(self, roles=None, areas=None, places=None):
        self.users: dict[str, User] = {}
        self.roles = roles or InMemoryRoleRepository()
        self.areas = areas or InMemoryAreaRepository()
        self.places = places or InMemoryPlaceRepository()

    def _hydrate(self, user: User) -> User:
        return replace(
            user,
            role=self.roles.get(user.role_id),
            area=self.areas.get(user.area_id),
            place=self.places.get(user.place_id),
        )

    def add(self, user: User) -> User:
        self.users[user.user_id] = user
        return self._hydrate(user)

    def get_by_id(self, user_id):
        user = self.users.get(user_id)
        return self._hydrate(user) if user else None

    def get_by_email(self, email):
        return next((self._hydrate(u) for u in self.users.values() if u.email == email), None)

    def get_by_face_id(self, face_id):
        return next((self._hydrate(u) for u in self.users.values() if u.face_id == face_id), None)

    def list(self):
        return [self._hydrate(u) for u in self.users.values()]

    def update_role(self, user_id, role_id):
        self.users[user_id] = replace(self.users[user_id], role_id=role_id)
        return self.get_by_id(user_id)


class InMemoryAttendanceRepository:
    def __init__(self, users: InMemoryUserRepository):
        self.records: dict[int, Attendance] = {}
        self.users = users
        self._ids = itertools.count(1)
        self.last_filter: AttendanceFilter | None = None

    def _hydrate(self, record: Attendance) -> Attendance:
        return replace(
            record,
            user=self.users.get_by_id(record.user_id),
            place=self.users.places.get(record.place_id),
        )

    def add(self, attendance: Attendance) -> Attendance:
        saved = replace(attendance, id=next(self._ids))
        self.records[saved.id] = saved
        return self._hydrate(saved)

    def update(self, attendance: Attendance) -> Attendance:
        self.records[attendance.id] = replace(attendance, user=None, place=None)
        return self._hydrate(self.records[attendance.id])

    def find_by_user_and_date(self, user_id, work_date):
        return next(
            (
                self._hydrate(r)
                for r in self.records.values()
                if r.user_id == user_id and r.work_date == work_date
            ),
            None,
        )

    def find_open_by_user_and_date(self, user_id, work_date):
        return next(
            (
                self._hydrate(r)
                for r in self.records.values()
                if r.user_id == user_id and r.work_date == work_date and r.exit_time is None
            ),
            None,
        )

    def list_by_user(self, user_id):
        return [self._hydrate(r) for r in self.records.values() if r.user_id == user_id]

    def search(self, criteria: AttendanceFilter):
        self.last_filter = criteria
        result = []
        for record in map(self._hydrate, self.records.values()):
            if criteria.user_id and record.user_id != criteria.user_id:
                continue
            if criteria.place_id and record.place_id != criteria.place_id:
                continue
            if criteria.area_id and record.user.area_id != criteria.area_id:
                continue
            if criteria.start_date and record.work_date < criteria.start_date:
                continue
            if criteria.end_date and record.work_date > criteria.end_date:
                continue
            result.append(record)
        return result


class FakeFaceRecognizer:
    """Maps image bytes to face ids.

    Images starting with b"no-face" contain no face; extra enrollment images
    starting with b"stranger" show a different person than the main image.
    """

    def __init__(self):
        self.faces: dict[bytes, str] = {}
        self.collection = False
        self._ids = itertools.count(1)
        self.indexed_external_ids: list[str] = []
        self.indexed_extra_images: list[tuple[bytes, ...]] = []
        self.supports_extra_images = True
        self.searches: list[bytes] = []

    def ensure_ready(self) -> None:
        self.collection = True

    def reset(self) -> bool:
        existed, self.collection = self.collection, False
        self.faces.clear()
        return existed

    def collection_exists(self) -> bool:
        return self.collection

    def index_face(
        self, image: bytes, external_id: str, extra_images: Sequence[bytes] = ()
    ) -> str:
        if any(img.startswith(b"no-face") for img in (image, *extra_images)):
            raise NoFaceDetectedError()
        if any(img.startswith(b"stranger") for img in extra_images):
            raise EnrollmentPhotosMismatchError()
        face_id = f"face-{next(self._ids)}"
        for img in (image, *extra_images):
            self.faces[img] = face_id
        self.indexed_external_ids.append(external_id)
        if extra_images:
            self.indexed_extra_images.append(tuple(extra_images))
        return face_id

    def search_face(self, image: bytes) -> str | None:
        self.searches.append(image)
        return self.faces.get(image)


class FixedClock:
    def __init__(self, at: datetime):
        self.at = at

    def now(self) -> datetime:
        return self.at

    def today(self) -> date:
        return self.at.date()

    def advance(self, **kwargs) -> None:
        self.at += timedelta(**kwargs)


class FakePasswordHasher:
    def hash(self, password: str) -> str:
        return f"hashed::{password}"

    def verify(self, password: str, hashed: str | None) -> bool:
        return hashed == f"hashed::{password}"


class FakeTokenService:
    def issue(self, user: User) -> str:
        return f"token-for-{user.user_id}"

    def decode(self, token: str) -> dict:
        return {"user_id": token.removeprefix("token-for-")}


class FakeReportExporter:
    def __init__(self):
        self.rows: list[ReportRow] | None = None

    def export(self, rows: list[ReportRow]) -> BytesIO:
        self.rows = rows
        return BytesIO(b"report")


def seed_catalog(roles, areas, places):
    return (
        roles.add(Role(id=None, name="employee")),
        areas.add(Area(id=None, name="Engineering")),
        places.add(Place(id=None, name="HQ", latitude="1", longitude="2", radius_meters=50)),
    )


class InMemoryFaceEmbeddingStore:
    """In-memory embedding store for the OpenCV face recognizer."""

    def __init__(self):
        self.rows: list[tuple[str, str, bytes]] = []

    def add(self, face_id: str, external_id: str, embedding: bytes) -> None:
        self.rows.append((face_id, external_id, embedding))

    def all(self) -> list[tuple[str, bytes]]:
        return [(face_id, embedding) for face_id, _, embedding in self.rows]

    def clear(self) -> int:
        deleted = len(self.rows)
        self.rows.clear()
        return deleted


class InMemoryPhotoStorage:
    """In-memory store of the users' registration photos."""

    def __init__(self):
        self.photos: dict[str, StoredPhoto] = {}

    def save(self, user_id: str, image: bytes, content_type: str) -> None:
        self.photos[user_id] = StoredPhoto(image=image, content_type=content_type)

    def get(self, user_id: str) -> StoredPhoto | None:
        return self.photos.get(user_id)


class InMemorySettingsRepository:
    """In-memory organization settings; defaults until something is saved."""

    def __init__(self):
        self.saved: OrganizationSettings | None = None

    def get(self) -> OrganizationSettings:
        return self.saved or OrganizationSettings()

    def save(self, settings: OrganizationSettings) -> OrganizationSettings:
        self.saved = settings
        return settings
