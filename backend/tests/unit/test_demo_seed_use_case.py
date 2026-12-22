from datetime import date, datetime, time

import pytest

from app.application.use_cases.demo_seed import DEMO_EMPLOYEES, DEMO_PLACES, SeedDemoData
from app.domain.entities import Role
from tests.fakes import (
    FakePasswordHasher,
    FixedClock,
    InMemoryAttendanceRepository,
    InMemoryUserRepository,
)

# A Wednesday, mid-morning: today's employees are still on shift.
NOW = datetime(2026, 12, 23, 10, 0)


@pytest.fixture
def users():
    repository = InMemoryUserRepository()
    repository.roles.add(Role(id=None, name="admin"))
    return repository


@pytest.fixture
def attendances(users):
    return InMemoryAttendanceRepository(users)


@pytest.fixture
def seed(users, attendances):
    return SeedDemoData(
        users.roles,
        users.areas,
        users.places,
        users,
        attendances,
        FakePasswordHasher(),
        FixedClock(NOW),
    )


def test_seed_creates_places_areas_and_employees_with_the_given_password(seed, users):
    summary = seed.execute("demo-pass")

    assert summary.places == len(DEMO_PLACES) == len(users.places.list())
    assert summary.employees == len(DEMO_EMPLOYEES)
    employees = [u for u in users.list() if u.role.name == "employee"]
    assert len(employees) == len(DEMO_EMPLOYEES)
    assert all(u.password_hash == "hashed::demo-pass" for u in employees)
    assert all(u.area and u.place for u in employees)
    assert len({u.face_id for u in employees}) == len(employees)


def test_seed_creates_past_shifts_and_open_shifts_today(seed, attendances):
    summary = seed.execute("demo-pass")

    records = list(attendances.records.values())
    assert summary.attendances == len(records) > 0
    past = [r for r in records if r.work_date < NOW.date()]
    today = [r for r in records if r.work_date == NOW.date()]
    assert all(r.exit_time and r.total_hours and r.total_hours > 0 for r in past)
    assert all(r.work_date.weekday() < 5 for r in records)
    assert today and all(r.exit_time is None and r.entry_time < time(10, 0) for r in today)
    assert min(r.work_date for r in records) >= date(2026, 12, 9)


def test_seed_twice_creates_nothing_new(seed, users, attendances):
    seed.execute("demo-pass")
    counts = (len(users.places.list()), len(users.areas.list()), len(users.list()))
    records = len(attendances.records)

    summary = seed.execute("demo-pass")

    assert (summary.places, summary.areas, summary.employees, summary.attendances) == (0, 0, 0, 0)
    assert (len(users.places.list()), len(users.areas.list()), len(users.list())) == counts
    assert len(attendances.records) == records
