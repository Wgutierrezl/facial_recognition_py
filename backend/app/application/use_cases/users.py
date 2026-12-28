"""User registration, authentication and lookups."""

from __future__ import annotations

from uuid import uuid4

from app.application.dto import RegisterUserCommand, SessionInfo, StoredPhoto
from app.application.ports import (
    FaceRecognizer,
    PasswordHasher,
    PhotoStorage,
    RoleRepository,
    TokenService,
    UserRepository,
)
from app.domain.entities import User
from app.domain.errors import (
    AdminDemotionNotAllowedError,
    EmailAlreadyRegisteredError,
    FaceAlreadyRegisteredError,
    InvalidCredentialsError,
    LastAdminRoleError,
    MultiPhotoEnrollmentNotSupportedError,
    RoleNotFoundError,
    UnknownFaceError,
    UserNotFoundError,
    UserPhotoNotFoundError,
)
from app.domain.rules import ADMIN_ROLE, ensure_enrollment_photo_limit


def _session_for(user: User, tokens: TokenService) -> SessionInfo:
    return SessionInfo(
        user_id=user.user_id,
        name=user.name,
        role=user.role.name if user.role else "",
        token=tokens.issue(user),
    )


class RegisterUser:
    def __init__(
        self,
        users: UserRepository,
        roles: RoleRepository,
        faces: FaceRecognizer,
        hasher: PasswordHasher,
        photos: PhotoStorage,
    ):
        self._users = users
        self._roles = roles
        self._faces = faces
        self._hasher = hasher
        self._photos = photos

    def execute(self, command: RegisterUserCommand) -> User:
        if self._users.get_by_email(command.email):
            raise EmailAlreadyRegisteredError()

        role = next((role for role in self._roles.list() if role.name == command.role_name), None)
        if role is None:
            raise RoleNotFoundError()

        ensure_enrollment_photo_limit(len(command.extra_images))
        if command.extra_images and not self._faces.supports_extra_images:
            raise MultiPhotoEnrollmentNotSupportedError()

        if any(self._faces.search_face(image) for image in (command.image, *command.extra_images)):
            raise FaceAlreadyRegisteredError()

        # The photo goes first: if storage fails, no face or user is left behind,
        # and an orphan photo of a failed registration is harmless.
        # Only the main photo is kept: it is the one shown to admins.
        user_id = str(uuid4())
        self._photos.save(user_id, command.image, command.image_content_type)

        self._faces.ensure_ready()
        face_id = self._faces.index_face(
            command.image, external_id=str(uuid4()), extra_images=command.extra_images
        )

        return self._users.add(
            User(
                user_id=user_id,
                name=command.name,
                email=command.email,
                password_hash=self._hasher.hash(command.password),
                role_id=role.id,
                area_id=command.area_id,
                place_id=command.place_id,
                face_id=face_id,
            )
        )


class LoginManually:
    def __init__(self, users: UserRepository, hasher: PasswordHasher, tokens: TokenService):
        self._users = users
        self._hasher = hasher
        self._tokens = tokens

    def execute(self, email: str, password: str) -> SessionInfo:
        user = self._users.get_by_email(email)
        if user is None or not self._hasher.verify(password, user.password_hash):
            raise InvalidCredentialsError()
        return _session_for(user, self._tokens)


class LoginByFace:
    def __init__(self, users: UserRepository, faces: FaceRecognizer, tokens: TokenService):
        self._users = users
        self._faces = faces
        self._tokens = tokens

    def execute(self, image: bytes) -> SessionInfo:
        face_id = self._faces.search_face(image)
        user = self._users.get_by_face_id(face_id) if face_id else None
        if user is None:
            raise UnknownFaceError()
        return _session_for(user, self._tokens)


class UserQueries:
    def __init__(self, users: UserRepository):
        self._users = users

    def get(self, user_id: str) -> User:
        user = self._users.get_by_id(user_id)
        if user is None:
            raise UserNotFoundError()
        return user

    def list(self) -> list[User]:
        return self._users.list()


class GetUserPhoto:
    def __init__(self, photos: PhotoStorage):
        self._photos = photos

    def execute(self, user_id: str) -> StoredPhoto:
        photo = self._photos.get(user_id)
        if photo is None:
            raise UserPhotoNotFoundError()
        return photo


class ChangeUserRole:
    """Change a user's role.

    Through the API (default) an admin may promote users but never change
    another admin's role, so admins cannot remove each other. The server
    command line passes ``can_demote_admins=True``; even then the system
    always keeps at least one admin.
    """

    def __init__(
        self, users: UserRepository, roles: RoleRepository, *, can_demote_admins: bool = False
    ):
        self._users = users
        self._roles = roles
        self._can_demote_admins = can_demote_admins

    def execute(self, user_id: str, role_id: int) -> User:
        user = self._users.get_by_id(user_id)
        if user is None:
            raise UserNotFoundError()
        role = self._roles.get(role_id)
        if role is None:
            raise RoleNotFoundError()

        if _is_admin(user) and role.name != ADMIN_ROLE:
            if not self._can_demote_admins:
                raise AdminDemotionNotAllowedError()
            if sum(1 for other in self._users.list() if _is_admin(other)) <= 1:
                raise LastAdminRoleError()

        return self._users.update_role(user_id, role.id)


def _is_admin(user: User) -> bool:
    return user.role is not None and user.role.name == ADMIN_ROLE
