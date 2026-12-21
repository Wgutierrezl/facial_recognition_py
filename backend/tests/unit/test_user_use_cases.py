import pytest

from app.application.dto import RegisterUserCommand
from app.application.use_cases.users import (
    LoginByFace,
    LoginManually,
    RegisterUser,
    UserQueries,
)
from app.domain.entities import Role
from app.domain.errors import (
    EmailAlreadyRegisteredError,
    EnrollmentPhotosMismatchError,
    FaceAlreadyRegisteredError,
    InvalidCredentialsError,
    MultiPhotoEnrollmentNotSupportedError,
    NoFaceDetectedError,
    RoleNotFoundError,
    TooManyEnrollmentPhotosError,
    UserNotFoundError,
)
from tests.fakes import (
    FakeFaceRecognizer,
    FakePasswordHasher,
    FakeTokenService,
    InMemoryUserRepository,
    seed_catalog,
)


@pytest.fixture
def users():
    repository = InMemoryUserRepository()
    seed_catalog(repository.roles, repository.areas, repository.places)
    return repository


@pytest.fixture
def faces():
    return FakeFaceRecognizer()


@pytest.fixture
def register(users, faces):
    return RegisterUser(users, users.roles, faces, FakePasswordHasher())


def command(name="alice", image=b"alice-face", email=None, extra_images=(), role_name=None):
    return RegisterUserCommand(
        name=name,
        email=email or f"{name}@example.com",
        password="pw",
        area_id=1,
        place_id=1,
        image=image,
        extra_images=extra_images,
        **({"role_name": role_name} if role_name else {}),
    )


def test_register_user_indexes_face_and_hashes_password(register, users, faces):
    user = register.execute(command())

    assert user.face_id == "face-1"
    assert faces.collection_exists()
    assert faces.search_face(b"alice-face") == "face-1"
    stored = users.get_by_id(user.user_id)
    assert stored.password_hash == "hashed::pw"
    assert stored.role.name == "employee"
    assert stored.area.name == "Engineering"
    assert stored.place.name == "HQ"
    assert faces.indexed_external_ids[0] != user.user_id  # opaque external id


def test_register_user_grants_the_role_named_in_the_command(register, users):
    users.roles.add(Role(id=None, name="admin"))

    employee = register.execute(command())
    admin = register.execute(command(name="root", image=b"root-face", role_name="admin"))

    assert users.get_by_id(employee.user_id).role.name == "employee"
    assert users.get_by_id(admin.user_id).role.name == "admin"


def test_register_user_without_the_role_in_the_catalog_touches_no_face(faces):
    users = InMemoryUserRepository()
    register = RegisterUser(users, users.roles, faces, FakePasswordHasher())

    with pytest.raises(RoleNotFoundError):
        register.execute(command())

    assert faces.searches == []
    assert users.list() == []


def test_register_user_with_taken_email_does_not_touch_faces(register, faces):
    register.execute(command())

    with pytest.raises(EmailAlreadyRegisteredError) as error:
        register.execute(command(image=b"other-face"))

    assert str(error.value) == "User with this email already exists"
    assert b"other-face" not in faces.faces


def test_register_user_with_known_face_is_rejected(register, users):
    register.execute(command())

    with pytest.raises(FaceAlreadyRegisteredError) as error:
        register.execute(command(name="bob", image=b"alice-face"))

    assert str(error.value) == "User with this face already exists"
    assert users.get_by_email("bob@example.com") is None


def test_register_user_without_face_creates_nothing(register, users):
    with pytest.raises(NoFaceDetectedError) as error:
        register.execute(command(image=b"no-face"))

    assert str(error.value) == "No se detectó ningún rostro en la imagen"
    assert users.list() == []


def test_register_user_enrolls_extra_photos_under_the_same_face(register, faces):
    user = register.execute(
        command(extra_images=(b"alice-face-left", b"alice-face-right"))
    )

    assert faces.indexed_extra_images == [(b"alice-face-left", b"alice-face-right")]
    assert faces.search_face(b"alice-face-left") == user.face_id
    assert faces.search_face(b"alice-face-right") == user.face_id


def test_register_user_with_more_than_two_extra_photos_creates_nothing(register, users, faces):
    with pytest.raises(TooManyEnrollmentPhotosError) as error:
        register.execute(command(extra_images=(b"a-1", b"a-2", b"a-3")))

    assert str(error.value) == "You can upload at most 2 extra photos"
    assert faces.faces == {}
    assert users.list() == []


def test_register_user_with_an_extra_photo_of_a_known_face_is_rejected(register, users):
    register.execute(command())

    with pytest.raises(FaceAlreadyRegisteredError):
        register.execute(command(name="bob", image=b"bob-face", extra_images=(b"alice-face",)))

    assert users.get_by_email("bob@example.com") is None


def test_register_user_with_an_extra_photo_of_another_person_creates_nothing(register, users):
    with pytest.raises(EnrollmentPhotosMismatchError):
        register.execute(command(extra_images=(b"stranger-face",)))

    assert users.list() == []


def test_register_user_with_extra_photos_on_a_single_photo_provider_touches_no_face(
    register, users, faces
):
    faces.supports_extra_images = False

    with pytest.raises(MultiPhotoEnrollmentNotSupportedError) as error:
        register.execute(command(extra_images=(b"alice-face-left",)))

    assert str(error.value) == "Extra photos are not supported by the configured face provider"
    assert faces.searches == []
    assert faces.faces == {}
    assert not faces.collection_exists()
    assert users.list() == []


def test_login_manually_returns_session(register, users):
    user = register.execute(command())

    session = LoginManually(users, FakePasswordHasher(), FakeTokenService()).execute(
        "alice@example.com", "pw"
    )

    assert (session.user_id, session.name, session.role, session.token) == (
        user.user_id,
        "alice",
        "employee",
        f"token-for-{user.user_id}",
    )


@pytest.mark.parametrize(("email", "password"), [("alice@example.com", "bad"), ("x@y.z", "pw")])
def test_login_manually_rejects_bad_credentials(register, users, email, password):
    register.execute(command())
    login = LoginManually(users, FakePasswordHasher(), FakeTokenService())

    with pytest.raises(InvalidCredentialsError):
        login.execute(email, password)


def test_login_by_face_returns_session(register, users, faces):
    user = register.execute(command())

    session = LoginByFace(users, faces, FakeTokenService()).execute(b"alice-face")

    assert session.user_id == user.user_id
    assert session.role == "employee"


def test_login_by_unknown_face_is_rejected(users, faces):
    with pytest.raises(UserNotFoundError) as error:
        LoginByFace(users, faces, FakeTokenService()).execute(b"stranger")

    assert str(error.value) == "User not found"


def test_login_by_face_indexed_without_user_is_rejected(users, faces):
    faces.index_face(b"orphan", "x")

    with pytest.raises(UserNotFoundError):
        LoginByFace(users, faces, FakeTokenService()).execute(b"orphan")


def test_user_queries(register, users):
    user = register.execute(command())
    queries = UserQueries(users)

    assert queries.get(user.user_id).email == "alice@example.com"
    assert [u.user_id for u in queries.list()] == [user.user_id]
    with pytest.raises(UserNotFoundError):
        queries.get("ghost")
