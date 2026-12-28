"""Domain errors.

Messages are part of the public HTTP contract (they reach clients verbatim),
so they must not change without updating the API contract tests. The base
class of each error decides its HTTP status (see adapters/inbound/http/errors.py).
"""

from __future__ import annotations


class DomainError(Exception):
    default_message = "Domain error"

    def __init__(self, message: str | None = None):
        super().__init__(message or self.default_message)


# --- Business rule violations (HTTP 400) ------------------------------------


class BusinessRuleViolationError(DomainError):
    """A request that breaks a business rule."""


class FaceNotRecognizedError(BusinessRuleViolationError):
    default_message = "Face not recognized"


class FaceMismatchError(BusinessRuleViolationError):
    default_message = "The face does not match the signed-in user"


class EntranceAlreadyRegisteredError(BusinessRuleViolationError):
    def __init__(self, entry_time: object):
        super().__init__(f"You already checked in today at {entry_time}")


class NoOpenAttendanceError(BusinessRuleViolationError):
    default_message = "There is no open check-in for today"


class MissingImageError(BusinessRuleViolationError):
    default_message = "An image is required"


class TooManyEnrollmentPhotosError(BusinessRuleViolationError):
    def __init__(self, limit: int):
        super().__init__(f"You can upload at most {limit} extra photos")


class EnrollmentPhotosMismatchError(BusinessRuleViolationError):
    default_message = "The extra photos must show the same person as the main photo"


class AdminDemotionNotAllowedError(BusinessRuleViolationError):
    default_message = "An admin's role can only be changed with the server command line"


class LastAdminRoleError(BusinessRuleViolationError):
    default_message = "The last admin cannot lose the admin role"


class MultiPhotoEnrollmentNotSupportedError(BusinessRuleViolationError):
    default_message = "Extra photos are not supported by the configured face provider"


# --- Not found (HTTP 404) ---------------------------------------------------


class NotFoundError(DomainError):
    pass


class UserNotFoundError(NotFoundError):
    default_message = "User not found"


class UserPhotoNotFoundError(NotFoundError):
    default_message = "User photo not found"


class RoleNotFoundError(NotFoundError):
    default_message = "Role not found"


class AreaNotFoundError(NotFoundError):
    default_message = "Area not found"


class PlaceNotFoundError(NotFoundError):
    default_message = "Place not found"


class NoAttendanceForFiltersError(NotFoundError):
    default_message = "No attendance matches the filters"


class NoAttendanceTodayError(NotFoundError):
    default_message = "You have not checked in today"


# --- Conflicts with existing data (HTTP 409) --------------------------------


class ConflictError(DomainError):
    pass


class EmailAlreadyRegisteredError(ConflictError):
    default_message = "A user with this email already exists"


class FaceAlreadyRegisteredError(ConflictError):
    default_message = "A user with this face already exists"


class DuplicateNameError(ConflictError):
    def __init__(self, name: str):
        super().__init__(f"An item named '{name}' already exists")


# --- Authentication (HTTP 401) ----------------------------------------------


class AuthenticationError(DomainError):
    pass


class InvalidCredentialsError(AuthenticationError):
    default_message = "Invalid email or password"


class UnknownFaceError(AuthenticationError):
    """Face login found nobody with this face."""

    default_message = "Face not recognized"


class InvalidTokenError(AuthenticationError):
    default_message = "Invalid authentication credentials"


# --- Unusable input and unavailable services --------------------------------


class NoFaceDetectedError(DomainError):
    """HTTP 422: the image is valid but shows no face."""

    default_message = "No face detected in the image"


class FaceRecognitionUnavailableError(DomainError):
    """HTTP 503: the face provider is misconfigured. ``reason`` is for operators only."""

    default_message = "Face recognition is not available"

    def __init__(self, reason: str):
        super().__init__()
        self.reason = reason
