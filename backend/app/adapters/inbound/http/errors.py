"""HTTP error helpers that reproduce the legacy error envelopes.

The legacy controllers raised HTTPException inside a broad ``try`` and then
re-wrapped it, so many "not found" situations reach clients as
``500 "Internal Server Error (): 404: <detail>"``. Those envelopes are part of
the public contract (see tests/api) and are built here explicitly.
"""

from __future__ import annotations

from fastapi import HTTPException, status

INTERNAL_SERVER_ERROR = "Internal Server Error"


def internal_error() -> HTTPException:
    return HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, INTERNAL_SERVER_ERROR)


def wrapped_internal_error(cause: object) -> HTTPException:
    return HTTPException(
        status.HTTP_500_INTERNAL_SERVER_ERROR, f"{INTERNAL_SERVER_ERROR} (): {cause}"
    )


def wrapped_bad_request(cause: object) -> HTTPException:
    return HTTPException(status.HTTP_400_BAD_REQUEST, f"there was an error {cause}")


def nested(status_code: int, detail: str) -> str:
    """Text of an HTTPException that was swallowed and re-wrapped by legacy code."""
    return f"{status_code}: {detail}"
