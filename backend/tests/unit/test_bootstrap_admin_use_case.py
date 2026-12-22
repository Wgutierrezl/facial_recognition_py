import pytest

from app.application.dto import BootstrapAdminCommand, StoredPhoto
from app.application.use_cases.bootstrap import BootstrapAdmin
from app.application.use_cases.users import RegisterUser
from app.domain.entities import Role
from app.domain.errors import EmailAlreadyRegisteredError
from tests.fakes import (
    FakeFaceRecognizer,
    FakePasswordHasher,
    InMemoryPhotoStorage,
    InMemoryUserRepository,
)


@pytest.fixture
def users():
    return InMemoryUserRepository()


@pytest.fixture
def photos():
    return InMemoryPhotoStorage()


@pytest.fixture
def bootstrap(users, photos):
    register = RegisterUser(users, users.roles, FakeFaceRecognizer(), FakePasswordHasher(), photos)
    return BootstrapAdmin(users.roles, users.areas, users.places, register)


def command(email="root@example.com", image=b"root-face"):
    return BootstrapAdminCommand(
        name="root",
        email=email,
        password="pw",
        image=image,
        area_name="Administration",
        place_name="Main office",
        latitude="6.25",
        longitude="-75.56",
        radius_meters=100,
    )


def test_bootstrap_creates_roles_area_place_and_an_admin_user(bootstrap, users):
    admin = bootstrap.execute(command())

    assert sorted(role.name for role in users.roles.list()) == ["admin", "employee"]
    assert [area.name for area in users.areas.list()] == ["Administration"]
    [place] = users.places.list()
    assert (place.name, place.latitude, place.longitude, place.radius_meters) == (
        "Main office", "6.25", "-75.56", 100
    )
    stored = users.get_by_id(admin.user_id)
    assert stored.role.name == "admin"
    assert stored.area.name == "Administration"
    assert stored.place.name == "Main office"
    assert stored.password_hash == "hashed::pw"


def test_bootstrap_reuses_existing_catalog_entries(bootstrap, users):
    users.roles.add(Role(id=None, name="employee"))
    bootstrap.execute(command())

    second = bootstrap.execute(command(email="other@example.com", image=b"other-face"))

    assert len(users.roles.list()) == 2
    assert len(users.areas.list()) == 1
    assert len(users.places.list()) == 1
    assert users.get_by_id(second.user_id).role.name == "admin"


def test_bootstrap_with_a_registered_email_creates_no_user(bootstrap, users):
    bootstrap.execute(command())

    with pytest.raises(EmailAlreadyRegisteredError):
        bootstrap.execute(command(image=b"other-face"))

    assert len(users.list()) == 1


def test_bootstrap_admin_stores_the_admin_photo(bootstrap, photos):
    admin = bootstrap.execute(command())

    assert photos.get(admin.user_id) == StoredPhoto(image=b"root-face", content_type="image/jpeg")
