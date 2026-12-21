"""Attendance check-in/check-out, queries and reports."""

from __future__ import annotations

from dataclasses import replace
from typing import BinaryIO

from app.application.dto import AttendanceFilter, ReportRow
from app.application.ports import (
    AttendanceRepository,
    Clock,
    FaceRecognizer,
    ReportExporter,
    UserRepository,
)
from app.domain.entities import Attendance
from app.domain.errors import (
    FaceMismatchError,
    FaceNotRecognizedError,
    MissingImageError,
    NoAttendanceForFiltersError,
    NoAttendanceTodayError,
    NoOpenAttendanceError,
    UserNotFoundError,
)
from app.domain.rules import ensure_no_entrance_today, worked_hours


class _FaceCheck:
    """Verifies that the image belongs to the given user."""

    def __init__(self, users: UserRepository, faces: FaceRecognizer):
        self._users = users
        self._faces = faces

    def verify(self, user_id: str, image: bytes) -> str:
        face_id = self._faces.search_face(image)
        if not face_id:
            raise FaceNotRecognizedError()

        user = self._users.get_by_id(user_id)
        if user is None:
            raise UserNotFoundError()
        if user.face_id != face_id:
            raise FaceMismatchError()
        return face_id


class RegisterEntrance:
    def __init__(
        self,
        attendances: AttendanceRepository,
        users: UserRepository,
        faces: FaceRecognizer,
        clock: Clock,
    ):
        self._attendances = attendances
        self._face_check = _FaceCheck(users, faces)
        self._clock = clock

    def execute(self, user_id: str, place_id: int, image: bytes | None) -> Attendance:
        if image is None:
            raise MissingImageError()

        face_id = self._face_check.verify(user_id, image)

        now = self._clock.now()
        ensure_no_entrance_today(self._attendances.find_by_user_and_date(user_id, now.date()))

        return self._attendances.add(
            Attendance(
                id=None,
                user_id=user_id,
                place_id=place_id,
                work_date=now.date(),
                entry_time=now.time(),
                exit_time=None,
                total_hours=0,
                face_verified=face_id,
            )
        )


class RegisterExit:
    def __init__(
        self,
        attendances: AttendanceRepository,
        users: UserRepository,
        faces: FaceRecognizer,
        clock: Clock,
    ):
        self._attendances = attendances
        self._face_check = _FaceCheck(users, faces)
        self._clock = clock

    def execute(self, user_id: str, image: bytes) -> Attendance:
        now = self._clock.now()
        open_attendance = self._attendances.find_open_by_user_and_date(user_id, now.date())
        if open_attendance is None:
            raise NoOpenAttendanceError()

        self._face_check.verify(user_id, image)

        exit_time = now.time()
        return self._attendances.update(
            replace(
                open_attendance,
                exit_time=exit_time,
                total_hours=worked_hours(open_attendance.entry_time, exit_time),
            )
        )


class AttendanceQueries:
    def __init__(self, attendances: AttendanceRepository, clock: Clock):
        self._attendances = attendances
        self._clock = clock

    def by_user(self, user_id: str) -> list[Attendance]:
        return self._attendances.list_by_user(user_id)

    def search(self, criteria: AttendanceFilter) -> list[Attendance]:
        return self._attendances.search(criteria)

    def current(self, user_id: str) -> Attendance:
        """Today's attendance of the user, open or closed."""
        attendance = self._attendances.find_by_user_and_date(user_id, self._clock.today())
        if attendance is None:
            raise NoAttendanceTodayError()
        return attendance


class AttendanceReport:
    def __init__(self, attendances: AttendanceRepository, exporter: ReportExporter):
        self._attendances = attendances
        self._exporter = exporter

    def execute(self, criteria: AttendanceFilter) -> BinaryIO:
        attendances = self._attendances.search(criteria)
        if not attendances:
            raise NoAttendanceForFiltersError()
        return self._exporter.export([self._to_row(a) for a in attendances])

    @staticmethod
    def _to_row(attendance: Attendance) -> ReportRow:
        user = attendance.user
        return ReportRow(
            user_name=user.name if user else "",
            place_name=attendance.place.name if attendance.place else "",
            area_name=user.area.name if user and user.area else "",
            work_date=attendance.work_date,
            entry_time=attendance.entry_time,
            exit_time=attendance.exit_time,
            total_hours=attendance.total_hours,
        )
