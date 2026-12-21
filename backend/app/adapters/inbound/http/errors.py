"""Map domain errors to HTTP responses.

Every error body is ``{"detail": "<message>"}``. The base class of a domain
error decides the status, so routers never catch domain errors themselves.
Anything else becomes FastAPI's plain 500 "Internal Server Error".
"""

from __future__ import annotations

import logging

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

from app.domain.errors import (
    AuthenticationError,
    BusinessRuleViolationError,
    ConflictError,
    DomainError,
    FaceRecognitionUnavailableError,
    NoFaceDetectedError,
    NotFoundError,
)

logger = logging.getLogger(__name__)

# Checked in order: the first matching base class wins.
STATUS_BY_ERROR: tuple[tuple[type[DomainError], int], ...] = (
    (BusinessRuleViolationError, status.HTTP_400_BAD_REQUEST),
    (AuthenticationError, status.HTTP_401_UNAUTHORIZED),
    (NotFoundError, status.HTTP_404_NOT_FOUND),
    (ConflictError, status.HTTP_409_CONFLICT),
    (NoFaceDetectedError, status.HTTP_422_UNPROCESSABLE_CONTENT),
    (FaceRecognitionUnavailableError, status.HTTP_503_SERVICE_UNAVAILABLE),
)


def _documented(description: str, examples: dict[str, str]) -> dict:
    return {
        "description": description,
        "content": {
            "application/json": {
                "examples": {name: {"value": {"detail": msg}} for name, msg in examples.items()}
            }
        },
    }


# Documentation of the token and role guards (app.adapters.inbound.http.dependencies).
AUTHENTICATED_RESPONSES: dict[int | str, dict] = {
    401: _documented(
        "Missing, invalid or expired token",
        {
            "MissingToken": "Not authenticated",
            "InvalidToken": "Invalid authentication credentials",
        },
    )
}
ADMIN_RESPONSES: dict[int | str, dict] = {
    403: _documented(
        "The token's role is not admin",
        {"NotAdmin": "You don't have permission to perform this action"},
    )
}


def status_for(error_type: type[DomainError]) -> int:
    for base, status_code in STATUS_BY_ERROR:
        if issubclass(error_type, base):
            return status_code
    return status.HTTP_500_INTERNAL_SERVER_ERROR


def error_responses(*errors: type[DomainError]) -> dict[int | str, dict]:
    """OpenAPI ``responses`` documenting the given errors with their messages."""
    responses: dict[int | str, dict] = {}
    for error_type in errors:
        code = status_for(error_type)
        message = _example_message(error_type)
        entry = responses.setdefault(
            code, {"description": "", "content": {"application/json": {"examples": {}}}}
        )
        entry["description"] = "; ".join(filter(None, (entry["description"], message)))
        entry["content"]["application/json"]["examples"][error_type.__name__] = {
            "value": {"detail": message}
        }
    return responses


def _example_message(error_type: type[DomainError]) -> str:
    try:
        return str(error_type())
    except TypeError:  # errors whose message needs arguments
        examples = {
            "EntranceAlreadyRegisteredError": ("08:01:12",),
            "TooManyEnrollmentPhotosError": (2,),
            "DuplicateNameError": ("Engineering",),
            "FaceRecognitionUnavailableError": ("",),
        }
        return str(error_type(*examples[error_type.__name__]))


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(DomainError)
    async def handle_domain_error(_request: Request, error: DomainError) -> JSONResponse:
        if isinstance(error, FaceRecognitionUnavailableError):
            logger.error("Face recognition unavailable: %s", error.reason)
        headers = {"WWW-Authenticate": "Bearer"} if isinstance(error, AuthenticationError) else None
        return JSONResponse(
            status_code=status_for(type(error)), content={"detail": str(error)}, headers=headers
        )
