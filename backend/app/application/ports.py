"""Outbound ports. Adapters in app.adapters.outbound implement these protocols."""

from __future__ import annotations

from collections.abc import Sequence
from datetime import date, datetime
from typing import BinaryIO, Protocol

from app.application.dto import AttendanceFilter, ReportRow, StoredPhoto
from app.domain.entities import Area, Attendance, OrganizationSettings, Place, Role, User


class RoleRepository(Protocol):
    def add(self, role: Role) -> Role: ...
    def get(self, role_id: int) -> Role | None: ...
    def list(self) -> list[Role]: ...


class AreaRepository(Protocol):
    def add(self, area: Area) -> Area: ...
    def get(self, area_id: int) -> Area | None: ...
    def list(self) -> list[Area]: ...


class PlaceRepository(Protocol):
    def add(self, place: Place) -> Place: ...
    def get(self, place_id: int) -> Place | None: ...
    def list(self) -> list[Place]: ...


class UserRepository(Protocol):
    """Returned users carry their role, area and place."""

    def add(self, user: User) -> User: ...
    def get_by_id(self, user_id: str) -> User | None: ...
    def get_by_email(self, email: str) -> User | None: ...
    def get_by_face_id(self, face_id: str) -> User | None: ...
    def list(self) -> list[User]: ...
    def update_role(self, user_id: str, role_id: int) -> User: ...


class SettingsRepository(Protocol):
    """Organization-wide settings. ``get`` returns the defaults when nothing is stored."""

    def get(self) -> OrganizationSettings: ...
    def save(self, settings: OrganizationSettings) -> OrganizationSettings: ...


class PhotoStorage(Protocol):
    """The registration photo of each user (one per user), kept outside the
    database: a local directory or an object storage bucket."""

    def save(self, user_id: str, image: bytes, content_type: str) -> None:
        """Store the photo, replacing the user's previous one."""

    def get(self, user_id: str) -> StoredPhoto | None: ...


class AttendanceRepository(Protocol):
    """Returned attendances carry their user (with area) and place."""

    def add(self, attendance: Attendance) -> Attendance: ...
    def update(self, attendance: Attendance) -> Attendance: ...
    def find_by_user_and_date(self, user_id: str, work_date: date) -> Attendance | None: ...
    def find_open_by_user_and_date(
        self, user_id: str, work_date: date
    ) -> Attendance | None: ...
    def list_by_user(self, user_id: str) -> list[Attendance]: ...
    def search(self, criteria: AttendanceFilter) -> list[Attendance]: ...


class FaceRecognizer(Protocol):
    """Provider-agnostic face gallery (AWS Rekognition, local OpenCV, ...).

    Provider details (collection id, region, model files, similarity
    threshold) are adapter configuration and never reach the use cases.
    """

    # Whether index_face can enroll extra photos under one face id. Checked
    # before any other face call, so an unsupported request reaches no provider.
    supports_extra_images: bool

    def ensure_ready(self) -> None:
        """Prepare the gallery (create collection / load models). Idempotent."""

    def reset(self) -> bool:
        """Delete every stored face. Returns False when there was nothing to delete."""

    def index_face(
        self, image: bytes, external_id: str, extra_images: Sequence[bytes] = ()
    ) -> str:
        """Store the face in the gallery and return its face id.

        ``extra_images`` are more photos of the same person, enrolled under the
        same face id so a later search can match any of them.

        Raises NoFaceDetectedError when any image has no face,
        EnrollmentPhotosMismatchError when an extra image shows another person,
        and MultiPhotoEnrollmentNotSupportedError when the provider cannot
        enroll extra images. Nothing is stored when it raises.
        """

    def search_face(self, image: bytes) -> str | None:
        """Return the face id of the best match above the adapter threshold, or None."""


class PasswordHasher(Protocol):
    def hash(self, password: str) -> str: ...
    def verify(self, password: str, hashed: str | None) -> bool: ...


class TokenService(Protocol):
    def issue(self, user: User) -> str: ...

    def decode(self, token: str) -> dict:
        """Return the claims. Raises InvalidTokenError."""


class ReportExporter(Protocol):
    def export(self, rows: list[ReportRow]) -> BinaryIO: ...


class Clock(Protocol):
    def now(self) -> datetime: ...
    def today(self) -> date: ...
