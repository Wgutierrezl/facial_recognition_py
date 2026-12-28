"""Fill a development database with demo places, areas, employees and attendance.

Runs from the command line (``python -m app.seed_demo``) so the app is not empty
while it is being tried out. It is idempotent: places and areas are matched by
name and employees by email, and attendance is only added for the employees
this run creates.

Demo employees have no face in the gallery: they log in with their password,
and the admin sees their initials instead of a photo.
"""

from __future__ import annotations

import random
from dataclasses import dataclass
from datetime import date, time, timedelta
from uuid import uuid4

from app.application.ports import (
    AreaRepository,
    AttendanceRepository,
    Clock,
    PasswordHasher,
    PlaceRepository,
    RoleRepository,
    UserRepository,
)
from app.domain.entities import Area, Attendance, Place, Role, User
from app.domain.rules import EMPLOYEE_ROLE, worked_hours

# (name, latitude, longitude): places around Medellín.
DEMO_PLACES = (
    ("Sede Centro", "6.2476", "-75.5658"),
    ("Sede Norte", "6.3373", "-75.5547"),
    ("Sede Sur", "6.1719", "-75.6110"),
)
DEMO_AREAS = ("Operaciones", "Ventas", "Recursos Humanos", "Tecnología")
# (name, email, area, place)
DEMO_EMPLOYEES = (
    ("Laura Martínez", "laura.martinez@demo.local", "Operaciones", "Sede Centro"),
    ("Carlos Ruiz", "carlos.ruiz@demo.local", "Ventas", "Sede Centro"),
    ("Ana Pérez", "ana.perez@demo.local", "Tecnología", "Sede Norte"),
    ("Jorge Gómez", "jorge.gomez@demo.local", "Operaciones", "Sede Norte"),
    ("Valentina Ríos", "valentina.rios@demo.local", "Recursos Humanos", "Sede Centro"),
    ("Andrés Castaño", "andres.castano@demo.local", "Tecnología", "Sede Sur"),
    ("Camila Restrepo", "camila.restrepo@demo.local", "Ventas", "Sede Sur"),
    ("Santiago Mejía", "santiago.mejia@demo.local", "Operaciones", "Sede Sur"),
)
# Working days of past attendance, counted back from yesterday.
PAST_WORKING_DAYS = 10
DEMO_RADIUS_METERS = 100


@dataclass(frozen=True)
class DemoSeedSummary:
    places: int
    areas: int
    employees: int
    attendances: int


class SeedDemoData:
    def __init__(
        self,
        roles: RoleRepository,
        areas: AreaRepository,
        places: PlaceRepository,
        users: UserRepository,
        attendances: AttendanceRepository,
        hasher: PasswordHasher,
        clock: Clock,
    ):
        self._roles = roles
        self._areas = areas
        self._places = places
        self._users = users
        self._attendances = attendances
        self._hasher = hasher
        self._clock = clock

    def execute(self, password: str) -> DemoSeedSummary:
        role = self._employee_role()
        places, new_places = self._ensure(
            self._places,
            DEMO_PLACES,
            lambda name, lat, lng: Place(
                id=None, name=name, latitude=lat, longitude=lng, radius_meters=DEMO_RADIUS_METERS
            ),
        )
        areas, new_areas = self._ensure(
            self._areas, [(name,) for name in DEMO_AREAS], lambda name: Area(id=None, name=name)
        )

        password_hash = self._hasher.hash(password)
        created = [
            self._users.add(
                User(
                    user_id=str(uuid4()),
                    name=name,
                    email=email,
                    password_hash=password_hash,
                    role_id=role.id,
                    area_id=areas[area].id,
                    place_id=places[place].id,
                    # Unique and never returned by the face recognizer.
                    face_id=f"demo-{uuid4()}",
                )
            )
            for name, email, area, place in DEMO_EMPLOYEES
            if self._users.get_by_email(email) is None
        ]

        attendances = sum(self._add_attendance(index, user) for index, user in enumerate(created))
        return DemoSeedSummary(new_places, new_areas, len(created), attendances)

    def _employee_role(self) -> Role:
        existing = next((r for r in self._roles.list() if r.name == EMPLOYEE_ROLE), None)
        return existing or self._roles.add(Role(id=None, name=EMPLOYEE_ROLE))

    @staticmethod
    def _ensure(repository, rows, build) -> tuple[dict, int]:
        """Entries by name, adding the missing ones; returns them and how many were added."""
        by_name = {item.name: item for item in repository.list()}
        added = 0
        for row in rows:
            if row[0] not in by_name:
                by_name[row[0]] = repository.add(build(*row))
                added += 1
        return by_name, added

    def _add_attendance(self, index: int, user: User) -> int:
        # Seeded per employee, so every run draws the same shifts.
        rng = random.Random(index)
        now = self._clock.now()
        today = now.date()
        added = 0
        for day in _past_working_days(today, PAST_WORKING_DAYS):
            if rng.random() < 0.1:  # an occasional day off
                continue
            entry = time(7, rng.randint(15, 59))
            exit_ = time(16, rng.randint(20, 59))
            self._attendances.add(
                Attendance(
                    id=None,
                    user_id=user.user_id,
                    place_id=user.place_id,
                    work_date=day,
                    entry_time=entry,
                    exit_time=exit_,
                    total_hours=worked_hours(entry, exit_),
                    face_verified="demo",
                )
            )
            added += 1

        # Today: most employees are on shift since the morning.
        entry_today = time(7, rng.randint(15, 59))
        if today.weekday() < 5 and index % 4 != 3 and entry_today < now.time():
            self._attendances.add(
                Attendance(
                    id=None,
                    user_id=user.user_id,
                    place_id=user.place_id,
                    work_date=today,
                    entry_time=entry_today,
                    face_verified="demo",
                )
            )
            added += 1
        return added


def _past_working_days(today: date, count: int) -> list[date]:
    days: list[date] = []
    day = today
    while len(days) < count:
        day -= timedelta(days=1)
        if day.weekday() < 5:
            days.append(day)
    return days
