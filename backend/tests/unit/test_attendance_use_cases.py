from datetime import date, datetime, time

import pytest

from app.application.dto import AttendanceFilter
from app.application.use_cases.attendance import (
    AttendanceQueries,
    AttendanceReport,
    RegisterEntrance,
    RegisterExit,
)
from app.domain.entities import Area, User
from app.domain.errors import (
    EntranceAlreadyRegisteredError,
    FaceMismatchError,
    FaceNotRecognizedError,
    NoAttendanceForFiltersError,
    NoAttendanceTodayError,
    NoOpenAttendanceError,
    UserNotFoundError,
)
from tests.fakes import (
    FakeFaceRecognizer,
    FakeReportExporter,
    FixedClock,
    InMemoryAttendanceRepository,
    InMemoryUserRepository,
    seed_catalog,
)

MONDAY_8AM = datetime(2026, 1, 5, 8, 0, 0)


class World:
    def __init__(self):
        self.users = InMemoryUserRepository()
        _, self.area, self.place = seed_catalog(
            self.users.roles, self.users.areas, self.users.places
        )
        self.attendances = InMemoryAttendanceRepository(self.users)
        self.faces = FakeFaceRecognizer()
        self.clock = FixedClock(MONDAY_8AM)
        self.entrance = RegisterEntrance(self.attendances, self.users, self.faces, self.clock)
        self.exit = RegisterExit(self.attendances, self.users, self.faces, self.clock)

    def add_user(self, name, area_id=None):
        image = f"{name}-face".encode()
        face_id = self.faces.index_face(image, name)
        self.users.add(
            User(
                user_id=f"id-{name}",
                name=name,
                email=f"{name}@x.com",
                password_hash=None,
                role_id=1,
                area_id=area_id if area_id is not None else self.area.id,
                place_id=self.place.id,
                face_id=face_id,
            )
        )
        return f"id-{name}", image


@pytest.fixture
def world():
    return World()


def test_register_entrance_creates_record_with_clock_time(world):
    user_id, image = world.add_user("alice")

    attendance = world.entrance.execute(user_id, world.place.id, image)

    assert attendance.id == 1
    assert attendance.work_date == date(2026, 1, 5)
    assert attendance.entry_time == time(8, 0, 0)
    assert attendance.exit_time is None
    assert attendance.total_hours == 0
    assert attendance.face_verified == "face-1"
    assert attendance.user.name == "alice"
    assert attendance.place.name == "HQ"


def test_register_entrance_with_unknown_face(world):
    user_id, _ = world.add_user("alice")

    with pytest.raises(FaceNotRecognizedError) as error:
        world.entrance.execute(user_id, 1, b"stranger")

    assert str(error.value) == "Face not recognized"


def test_register_entrance_with_another_users_face(world):
    alice_id, _ = world.add_user("alice")
    _, bob_image = world.add_user("bob")

    with pytest.raises(FaceMismatchError) as error:
        world.entrance.execute(alice_id, 1, bob_image)

    assert str(error.value) == "The face does not match the signed-in user"


def test_register_entrance_for_unknown_user(world):
    _, image = world.add_user("alice")

    with pytest.raises(UserNotFoundError):
        world.entrance.execute("ghost", 1, image)


def test_register_entrance_twice_the_same_day_is_rejected(world):
    user_id, image = world.add_user("alice")
    world.entrance.execute(user_id, 1, image)
    world.exit.execute(user_id, image)

    with pytest.raises(EntranceAlreadyRegisteredError):
        world.entrance.execute(user_id, 1, image)


def test_register_entrance_on_a_new_day_is_allowed(world):
    user_id, image = world.add_user("alice")
    world.entrance.execute(user_id, 1, image)
    world.clock.advance(days=1)

    attendance = world.entrance.execute(user_id, 1, image)

    assert attendance.work_date == date(2026, 1, 6)


def test_register_exit_closes_record_and_computes_hours(world):
    user_id, image = world.add_user("alice")
    entrance = world.entrance.execute(user_id, 1, image)
    world.clock.advance(hours=8, minutes=30)

    attendance = world.exit.execute(user_id, image)

    assert attendance.id == entrance.id
    assert attendance.exit_time == time(16, 30)
    assert attendance.total_hours == 8.5
    assert world.attendances.records[entrance.id].exit_time == time(16, 30)


def test_register_exit_without_open_record(world):
    user_id, image = world.add_user("alice")

    with pytest.raises(NoOpenAttendanceError) as error:
        world.exit.execute(user_id, image)

    assert str(error.value) == "There is no open check-in for today"


def test_register_exit_with_unknown_face(world):
    user_id, image = world.add_user("alice")
    world.entrance.execute(user_id, 1, image)

    with pytest.raises(FaceNotRecognizedError) as error:
        world.exit.execute(user_id, b"stranger")

    assert str(error.value) == "Face not recognized"


def test_register_exit_with_another_users_face(world):
    alice_id, alice_image = world.add_user("alice")
    _, bob_image = world.add_user("bob")
    world.entrance.execute(alice_id, 1, alice_image)

    with pytest.raises(FaceMismatchError):
        world.exit.execute(alice_id, bob_image)


def test_register_exit_from_yesterday_is_not_found(world):
    user_id, image = world.add_user("alice")
    world.entrance.execute(user_id, 1, image)
    world.clock.advance(days=1)

    with pytest.raises(NoOpenAttendanceError):
        world.exit.execute(user_id, image)


def test_attendance_queries(world):
    alice_id, alice_image = world.add_user("alice")
    bob_id, bob_image = world.add_user("bob")
    queries = AttendanceQueries(world.attendances, world.clock)
    world.entrance.execute(alice_id, 1, alice_image)

    assert [a.user_id for a in queries.by_user(alice_id)] == [alice_id]
    assert queries.by_user(bob_id) == []
    assert queries.current(alice_id).user_id == alice_id
    with pytest.raises(NoAttendanceTodayError):
        queries.current(bob_id)
    assert len(queries.search(AttendanceFilter())) == 1


def test_report_maps_rows_and_exports(world):
    world.users.areas.add(Area(id=None, name="Sales"))
    alice_id, alice_image = world.add_user("alice")
    world.entrance.execute(alice_id, 1, alice_image)
    exporter = FakeReportExporter()
    criteria = AttendanceFilter(user_id=alice_id)

    output = AttendanceReport(world.attendances, exporter).execute(criteria)

    assert output.read() == b"report"
    assert world.attendances.last_filter == criteria
    [row] = exporter.rows
    assert (row.user_name, row.place_name, row.area_name) == ("alice", "HQ", "Engineering")
    assert (row.work_date, row.entry_time, row.exit_time, row.total_hours) == (
        date(2026, 1, 5),
        time(8, 0),
        None,
        0,
    )


def test_report_uses_empty_area_name_when_user_has_no_area(world):
    alice_id, alice_image = world.add_user("alice", area_id=0)
    world.entrance.execute(alice_id, 1, alice_image)
    exporter = FakeReportExporter()

    AttendanceReport(world.attendances, exporter).execute(AttendanceFilter())

    assert exporter.rows[0].area_name == ""


def test_report_without_rows_fails(world):
    with pytest.raises(NoAttendanceForFiltersError) as error:
        AttendanceReport(world.attendances, FakeReportExporter()).execute(AttendanceFilter())

    assert str(error.value) == "No attendance matches the filters"
