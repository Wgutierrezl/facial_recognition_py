from datetime import date, time

import pytest

from app.domain.entities import Attendance
from app.domain.errors import EntranceAlreadyRegisteredError
from app.domain.rules import ensure_no_entrance_today, worked_hours


@pytest.mark.parametrize(
    ("entry", "exit_", "expected"),
    [
        (time(8, 0), time(17, 0), 9.0),
        (time(8, 0), time(16, 30), 8.5),
        (time(8, 0, 0), time(8, 20, 0), 0.33),
        (time(8, 0), time(8, 0), 0.0),
    ],
)
def test_worked_hours_rounds_to_two_decimals(entry, exit_, expected):
    assert worked_hours(entry, exit_) == expected


def test_worked_hours_is_negative_when_exit_is_before_entry():
    # Legacy behavior kept: shifts crossing midnight are not supported.
    assert worked_hours(time(22, 0), time(2, 0)) == -20.0


def test_entrance_is_allowed_when_there_is_no_record_today():
    ensure_no_entrance_today(None)


def test_entrance_is_rejected_when_already_checked_in_today():
    existing = Attendance(
        id=1,
        user_id="u",
        place_id=1,
        work_date=date(2026, 1, 5),
        entry_time=time(8, 0, 1, 250),
    )

    with pytest.raises(EntranceAlreadyRegisteredError) as error:
        ensure_no_entrance_today(existing)

    assert str(error.value) == "you cant check the entrance, because you checked at 08:00:01.000250"
