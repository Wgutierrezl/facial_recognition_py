"""SQLAlchemy repositories against an in-memory SQLite database."""

from dataclasses import replace
from datetime import date, time

import pytest
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.adapters.outbound.sqlalchemy.models import Base
from app.adapters.outbound.sqlalchemy.repositories import (
    SqlAlchemyAreaRepository,
    SqlAlchemyAttendanceRepository,
    SqlAlchemyPlaceRepository,
    SqlAlchemyRoleRepository,
    SqlAlchemySettingsRepository,
    SqlAlchemyUserRepository,
)
from app.application.dto import AttendanceFilter
from app.domain.entities import Area, Attendance, OrganizationSettings, Place, Role, User
from app.domain.errors import DuplicateNameError


@pytest.fixture
def engine():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    yield engine
    engine.dispose()


@pytest.fixture
def session(engine):
    with sessionmaker(bind=engine)() as session:
        yield session


@pytest.fixture
def seeded(session):
    role = SqlAlchemyRoleRepository(session).add(Role(id=None, name="employee"))
    eng = SqlAlchemyAreaRepository(session).add(Area(id=None, name="Engineering"))
    sales = SqlAlchemyAreaRepository(session).add(Area(id=None, name="Sales"))
    hq = SqlAlchemyPlaceRepository(session).add(
        Place(id=None, name="HQ", latitude="1", longitude="2", radius_meters=10)
    )
    branch = SqlAlchemyPlaceRepository(session).add(
        Place(id=None, name="Branch", latitude="3", longitude="4")
    )
    users = SqlAlchemyUserRepository(session)
    alice = users.add(_user("alice", role.id, eng.id, hq.id))
    bob = users.add(_user("bob", role.id, sales.id, branch.id))
    return {"role": role, "eng": eng, "sales": sales, "hq": hq, "branch": branch,
            "alice": alice, "bob": bob}


def _user(name, role_id, area_id, place_id):
    return User(
        user_id=f"id-{name}",
        name=name,
        email=f"{name}@x.com",
        password_hash="hash",
        role_id=role_id,
        area_id=area_id,
        place_id=place_id,
        face_id=f"face-{name}",
    )


def _attendance(user, place, day, exit_time=None):
    return Attendance(
        id=None,
        user_id=user.user_id,
        place_id=place.id,
        work_date=day,
        entry_time=time(8, 0),
        exit_time=exit_time,
        total_hours=0,
        face_verified=user.face_id,
    )


def test_schema_keeps_legacy_table_and_column_names(engine):
    inspector = inspect(engine)

    # Additions: face_embeddings (the OpenCV face recognizer's store) and
    # app_settings (organization-wide settings, key/value rows).
    assert set(inspector.get_table_names()) == {
        "roles", "areas", "places", "users", "attendance", "face_embeddings", "app_settings",
    }
    assert {c["name"] for c in inspector.get_columns("app_settings")} == {"key", "value"}
    assert {c["name"] for c in inspector.get_columns("users")} == {
        "user_id", "name", "email", "password_hash", "role_id", "area_id", "place_id", "face_id",
    }
    assert {c["name"] for c in inspector.get_columns("attendance")} == {
        "id", "user_id", "place_id", "work_date", "entry_time", "exit_time", "total_hours",
        "face_verified",
    }


@pytest.mark.parametrize(
    ("repository_class", "item"),
    [
        (SqlAlchemyRoleRepository, Role(id=None, name="admin")),
        (SqlAlchemyAreaRepository, Area(id=None, name="Engineering")),
        (SqlAlchemyPlaceRepository, Place(id=None, name="HQ", latitude="1", longitude="2")),
    ],
)
def test_catalog_repositories_add_get_list_and_reject_duplicates(session, repository_class, item):
    repository = repository_class(session)

    saved = repository.add(item)

    assert saved.id == 1
    assert repository.get(1) == saved
    assert repository.get(99) is None
    assert repository.list() == [saved]
    with pytest.raises(DuplicateNameError):
        repository.add(item)
    assert repository.list() == [saved]  # session still usable after rollback


def test_place_default_radius(session):
    saved = SqlAlchemyPlaceRepository(session).add(
        Place(id=None, name="HQ", latitude="1", longitude="2")
    )

    assert saved.radius_meters == 50


def test_user_repository_loads_relations(session, seeded):
    users = SqlAlchemyUserRepository(session)

    alice = users.get_by_id("id-alice")

    assert alice.role.name == "employee"
    assert alice.area.name == "Engineering"
    assert alice.place.name == "HQ"
    assert users.get_by_email("alice@x.com") == alice
    assert users.get_by_face_id("face-alice") == alice
    assert users.get_by_id("ghost") is None
    assert users.get_by_email("ghost@x.com") is None
    assert users.get_by_face_id("ghost") is None
    assert sorted(u.name for u in users.list()) == ["alice", "bob"]


def test_attendance_add_update_and_lookups(session, seeded):
    repository = SqlAlchemyAttendanceRepository(session)
    alice, hq = seeded["alice"], seeded["hq"]
    today = date(2026, 1, 5)

    created = repository.add(_attendance(alice, hq, today))

    assert created.id == 1
    assert created.user.name == "alice"
    assert created.user.role.name == "employee"
    assert created.place.name == "HQ"
    assert repository.find_by_user_and_date(alice.user_id, today) == created
    assert repository.find_open_by_user_and_date(alice.user_id, today) == created
    assert repository.find_by_user_and_date(alice.user_id, date(2026, 1, 6)) is None

    closed = repository.update(replace(created, exit_time=time(17, 0), total_hours=9.0))

    assert (closed.exit_time, closed.total_hours) == (time(17, 0), 9.0)
    assert repository.find_open_by_user_and_date(alice.user_id, today) is None
    assert repository.find_by_user_and_date(alice.user_id, today) == closed
    assert repository.list_by_user(alice.user_id) == [closed]
    assert repository.list_by_user("ghost") == []
    assert repository.search(AttendanceFilter()) == [closed]


def test_attendance_search_applies_every_filter(session, seeded):
    repository = SqlAlchemyAttendanceRepository(session)
    alice, bob = seeded["alice"], seeded["bob"]
    repository.add(_attendance(alice, seeded["hq"], date(2026, 1, 5)))
    repository.add(_attendance(alice, seeded["branch"], date(2026, 1, 10)))
    repository.add(_attendance(bob, seeded["branch"], date(2026, 1, 7)))

    def names(**criteria):
        return sorted(
            (a.user.name, a.work_date.day) for a in repository.search(AttendanceFilter(**criteria))
        )

    assert names() == [("alice", 5), ("alice", 10), ("bob", 7)]
    assert names(user_id=alice.user_id) == [("alice", 5), ("alice", 10)]
    assert names(place_id=seeded["branch"].id) == [("alice", 10), ("bob", 7)]
    assert names(area_id=seeded["sales"].id) == [("bob", 7)]
    assert names(start_date=date(2026, 1, 6)) == [("alice", 10), ("bob", 7)]
    assert names(end_date=date(2026, 1, 7)) == [("alice", 5), ("bob", 7)]
    report_row = repository.search(AttendanceFilter(area_id=seeded["sales"].id))[0]
    assert report_row.user.area.name == "Sales"


def test_user_repository_updates_the_role(session, seeded):
    admin = SqlAlchemyRoleRepository(session).add(Role(id=None, name="admin"))
    users = SqlAlchemyUserRepository(session)

    updated = users.update_role("id-alice", admin.id)

    assert updated.role == admin
    assert users.get_by_id("id-alice").role == admin
    assert users.get_by_id("id-bob").role == seeded["role"]


def test_settings_repository_returns_defaults_then_the_saved_settings(engine, session):
    repository = SqlAlchemySettingsRepository(session)

    assert "app_settings" in inspect(engine).get_table_names()
    assert repository.get() == OrganizationSettings(time_format="24h")
    assert repository.save(OrganizationSettings(time_format="12h")) == OrganizationSettings(
        time_format="12h"
    )
    assert repository.get().time_format == "12h"
    assert repository.save(OrganizationSettings(time_format="24h")).time_format == "24h"
    assert SqlAlchemySettingsRepository(session).get().time_format == "24h"
