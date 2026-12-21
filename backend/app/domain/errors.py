"""Domain errors.

Messages are part of the public HTTP contract (they reach clients verbatim),
so they must not change without updating the API contract tests.
"""

from __future__ import annotations


class DomainError(Exception):
    default_message = "Domain error"

    def __init__(self, message: str | None = None):
        super().__init__(message or self.default_message)


# --- Business rule violations (reported to clients as 400) -----------------


class BusinessRuleViolationError(DomainError):
    """A request that breaks a business rule. Legacy code raised ValueError."""


class EmailAlreadyRegisteredError(BusinessRuleViolationError):
    default_message = "User with this email already exists"


class FaceAlreadyRegisteredError(BusinessRuleViolationError):
    default_message = "User with this face already exists"


class FaceNotRecognizedError(BusinessRuleViolationError):
    default_message = "your face doesnt coincide with the facial rekognition"


class FaceMismatchError(BusinessRuleViolationError):
    default_message = "your face doesnt coincide with the user save in the bd"


class EntranceAlreadyRegisteredError(BusinessRuleViolationError):
    def __init__(self, entry_time: object):
        super().__init__(
            f"you cant check the entrance, because you checked at {entry_time}"
        )


class NoOpenAttendanceError(BusinessRuleViolationError):
    default_message = "You already checked out"


class MissingImageError(BusinessRuleViolationError):
    default_message = "you must to upload a image"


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


# --- Lookups and other failures ---------------------------------------------


class NotFoundError(DomainError):
    pass


class UserNotFoundError(NotFoundError):
    default_message = "User not found"


class RoleNotFoundError(NotFoundError):
    default_message = "Role not found"


class AreaNotFoundError(NotFoundError):
    default_message = "Area not found"


class PlaceNotFoundError(NotFoundError):
    default_message = "Place not found"


class NoAttendanceForFiltersError(NotFoundError):
    default_message = "No existen asistencias con los filtros enviados"


class InvalidCredentialsError(DomainError):
    default_message = "Invalid credentials ()"


class DuplicateNameError(DomainError):
    def __init__(self, name: str):
        super().__init__(f"An item named '{name}' already exists")


class NoFaceDetectedError(DomainError):
    default_message = "No se detectó ningún rostro en la imagen"


class InvalidTokenError(DomainError):
    default_message = "Invalid authentication credentials"
