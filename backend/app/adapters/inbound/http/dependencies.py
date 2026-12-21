"""FastAPI dependencies: unit-of-work session, authentication, role guard, use cases."""

from collections.abc import Iterator
from typing import Any

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.domain.errors import InvalidTokenError

# The composition root (app.config.container.Container) is stored in
# app.state.container. It is typed as Any here so this inbound adapter does not
# import the composition root (dependencies point inward only).
security = HTTPBearer()


def get_container(request: Request) -> Any:
    return request.app.state.container


def get_session(container: Any = Depends(get_container)) -> Iterator[Any]:
    session = container.session_factory()
    try:
        yield session
    finally:
        session.close()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    container: Any = Depends(get_container),
) -> dict:
    try:
        return container.token_service.decode(credentials.credentials)
    except InvalidTokenError as error:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail=str(error)
        ) from error


def require_roles(*roles: str):
    def role_checker(claims: dict = Depends(get_current_user)) -> dict:
        if claims.get("role") not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to perform this action",
            )
        return claims

    return role_checker


def use_case(factory_name: str):
    """Dependency that builds a use case from the container for this request's session."""

    def provider(
        container: Any = Depends(get_container), session: Any = Depends(get_session)
    ):
        return getattr(container, factory_name)(session)

    provider.__name__ = f"provide_{factory_name}"
    return provider
