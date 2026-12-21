import pytest

from app.application.use_cases.catalog import AreaUseCases, PlaceUseCases, RoleUseCases
from app.domain.errors import (
    AreaNotFoundError,
    DuplicateNameError,
    PlaceNotFoundError,
    RoleNotFoundError,
)
from tests.fakes import InMemoryAreaRepository, InMemoryPlaceRepository, InMemoryRoleRepository


def test_role_use_cases_create_get_and_list():
    use_cases = RoleUseCases(InMemoryRoleRepository())

    created = use_cases.create("admin")

    assert created.id == 1
    assert created.name == "admin"
    assert use_cases.get(1) == created
    assert use_cases.list() == [created]


def test_area_use_cases_create_get_and_list():
    use_cases = AreaUseCases(InMemoryAreaRepository())

    created = use_cases.create("Engineering")

    assert use_cases.get(created.id) == created
    assert use_cases.list() == [created]


def test_place_use_cases_create_get_and_list():
    use_cases = PlaceUseCases(InMemoryPlaceRepository())

    created = use_cases.create(name="HQ", latitude="6.2", longitude="-75.5", radius_meters=80)

    assert (created.name, created.latitude, created.longitude, created.radius_meters) == (
        "HQ",
        "6.2",
        "-75.5",
        80,
    )
    assert use_cases.get(created.id) == created
    assert use_cases.list() == [created]


@pytest.mark.parametrize(
    ("use_cases", "error"),
    [
        (RoleUseCases(InMemoryRoleRepository()), RoleNotFoundError),
        (AreaUseCases(InMemoryAreaRepository()), AreaNotFoundError),
        (PlaceUseCases(InMemoryPlaceRepository()), PlaceNotFoundError),
    ],
)
def test_get_missing_item_raises_not_found(use_cases, error):
    with pytest.raises(error):
        use_cases.get(42)


def test_duplicate_name_is_propagated():
    use_cases = RoleUseCases(InMemoryRoleRepository())
    use_cases.create("admin")

    with pytest.raises(DuplicateNameError):
        use_cases.create("admin")
