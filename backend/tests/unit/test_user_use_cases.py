from dataclasses import replace

import pytest

from app.application.dto import RegisterUserCommand, StoredPhoto
from app.application.use_cases.users import (
    ChangeUserRole,
    GetUserPhoto,
    LoginByFace,
    LoginManually,
    RegisterUser,
    UserQueries,
)
from app.domain.entities import Role
from app.domain.errors import (
    AdminDemotionNotAllowedError,
    EmailAlreadyRegisteredError,
    EnrollmentPhotosMismatchError,
    FaceAlreadyRegisteredError,
    InvalidCredentialsError,
    LastAdminRoleError,
    MultiPhotoEnrollmentNotSupportedError,
    NoFaceDetectedError,
    RoleNotFoundError,
    TooManyEnrollmentPhotosError,
    UnknownFaceError,
    UserNotFoundError,
    UserPhotoNotFoundError,
)
from tests.fakes import (
    FakeFaceRecognizer,
    FakePasswordHasher,
    FakeTokenService,
    InMemoryPhotoStorage,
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
def photos():
    return InMemoryPhotoStorage()


@pytest.fixture
def register(users, faces, photos):
    return RegisterUser(users, users.roles, faces, FakePasswordHasher(), photos)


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


def test_register_user_stores_the_main_photo_with_its_content_type(register, photos):
    user = register.execute(
        replace(
            command(extra_images=(b"alice-extra",)),
            image_content_type="image/png",
        )
    )

    stored = photos.get(user.user_id)
    assert stored == StoredPhoto(image=b"alice-face", content_type="image/png")
    assert list(photos.photos) == [user.user_id]  # extra images are not stored


def test_register_user_stores_the_photo_as_jpeg_by_default(register, photos):
    user = register.execute(command())

    assert photos.get(user.user_id) == StoredPhoto(image=b"alice-face", content_type="image/jpeg")


def test_rejected_registration_stores_no_photo(register, photos):
    register.execute(command())

    with pytest.raises(FaceAlreadyRegisteredError):
        register.execute(command(name="bob"))

    assert len(photos.photos) == 1


def test_get_user_photo_returns_the_stored_photo(register, photos):
    user = register.execute(command())

    assert GetUserPhoto(photos).execute(user.user_id) == StoredPhoto(
        image=b"alice-face", content_type="image/jpeg"
    )


def test_get_user_photo_without_a_stored_photo_fails(photos):
    with pytest.raises(UserPhotoNotFoundError):
        GetUserPhoto(photos).execute("ghost")


def test_register_user_grants_the_role_named_in_the_command(register, users):
    users.roles.add(Role(id=None, name="admin"))

    employee = register.execute(command())
    admin = register.execute(command(name="root", image=b"root-face", role_name="admin"))

    assert users.get_by_id(employee.user_id).role.name == "employee"
    assert users.get_by_id(admin.user_id).role.name == "admin"


def test_register_user_without_the_role_in_the_catalog_touches_no_face(faces):
    users = InMemoryUserRepository()
    register = RegisterUser(users, users.roles, faces, FakePasswordHasher(), InMemoryPhotoStorage())

    with pytest.raises(RoleNotFoundError):
        register.execute(command())

    assert faces.searches == []
    assert users.list() == []


def test_register_user_with_taken_email_does_not_touch_faces(register, faces):
    register.execute(command())

    with pytest.raises(EmailAlreadyRegisteredError) as error:
        register.execute(command(image=b"other-face"))

    assert str(error.value) == "A user with this email already exists"
    assert b"other-face" not in faces.faces


def test_register_user_with_known_face_is_rejected(register, users):
    register.execute(command())

    with pytest.raises(FaceAlreadyRegisteredError) as error:
        register.execute(command(name="bob", image=b"alice-face"))

    assert str(error.value) == "A user with this face already exists"
    assert users.get_by_email("bob@example.com") is None


def test_register_user_without_face_creates_nothing(register, users):
    with pytest.raises(NoFaceDetectedError) as error:
        register.execute(command(image=b"no-face"))

    assert str(error.value) == "No face detected in the image"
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
    with pytest.raises(UnknownFaceError) as error:
        LoginByFace(users, faces, FakeTokenService()).execute(b"stranger")

    assert str(error.value) == "Face not recognized"


def test_login_by_face_indexed_without_user_is_rejected(users, faces):
    faces.index_face(b"orphan", "x")

    with pytest.raises(UnknownFaceError):
        LoginByFace(users, faces, FakeTokenService()).execute(b"orphan")


def test_user_queries(register, users):
    user = register.execute(command())
    queries = UserQueries(users)

    assert queries.get(user.user_id).email == "alice@example.com"
    assert [u.user_id for u in queries.list()] == [user.user_id]
    with pytest.raises(UserNotFoundError):
        queries.get("ghost")


# --- Changing roles ----------------------------------------------------------


@pytest.fixture
def change_role(users):
    return ChangeUserRole(users, users.roles)


@pytest.fixture
def admin_role(users):
    return users.roles.add(Role(id=None, name="admin"))


def test_change_user_role_promotes_an_employee(register, users, change_role, admin_role):
    alice = register.execute(command())

    updated = change_role.execute(alice.user_id, admin_role.id)

    assert updated.role == admin_role
    assert users.get_by_id(alice.user_id).role == admin_role


def test_change_user_role_rejects_unknown_user_or_role(register, users, change_role, admin_role):
    alice = register.execute(command())

    with pytest.raises(UserNotFoundError):
        change_role.execute("ghost", admin_role.id)
    with pytest.raises(RoleNotFoundError):
        change_role.execute(alice.user_id, 999)

    assert users.get_by_id(alice.user_id).role.name == "employee"


def test_an_admin_cannot_be_demoted_through_the_api_use_case(
    register, users, change_role, admin_role
):
    root = register.execute(command(name="root", image=b"root-face", role_name="admin"))
    register.execute(command(name="ops", image=b"ops-face", role_name="admin"))
    employee_role_id = register.execute(command()).role_id

    with pytest.raises(AdminDemotionNotAllowedError) as error:
        change_role.execute(root.user_id, employee_role_id)

    assert str(error.value) == (
        "An admin's role can only be changed with the server command line"
    )
    assert users.get_by_id(root.user_id).role == admin_role


def test_the_server_command_demotes_an_admin_while_another_admin_remains(
    register, users, admin_role
):
    root = register.execute(command(name="root", image=b"root-face", role_name="admin"))
    register.execute(command(name="ops", image=b"ops-face", role_name="admin"))
    employee_role_id = register.execute(command()).role_id
    server = ChangeUserRole(users, users.roles, can_demote_admins=True)

    assert server.execute(root.user_id, employee_role_id).role.name == "employee"


def test_the_server_command_never_demotes_the_last_admin(register, users, admin_role):
    root = register.execute(command(name="root", image=b"root-face", role_name="admin"))
    employee_role_id = register.execute(command()).role_id
    server = ChangeUserRole(users, users.roles, can_demote_admins=True)

    with pytest.raises(LastAdminRoleError) as error:
        server.execute(root.user_id, employee_role_id)

    assert str(error.value) == "The last admin cannot lose the admin role"
    assert users.get_by_id(root.user_id).role == admin_role


def test_keeping_an_admin_as_admin_is_allowed(register, change_role, admin_role):
    root = register.execute(command(name="root", image=b"root-face", role_name="admin"))

    assert change_role.execute(root.user_id, admin_role.id).role == admin_role


class FailingPhotoStorage(InMemoryPhotoStorage):
    def save(self, user_id: str, image: bytes, content_type: str) -> None:
        raise OSError("bucket unavailable")


def test_registration_whose_photo_cannot_be_stored_creates_no_user(users, faces):
    register = RegisterUser(users, users.roles, faces, FakePasswordHasher(), FailingPhotoStorage())

    with pytest.raises(OSError):
        register.execute(command())

    assert users.get_by_email(command().email) is None
