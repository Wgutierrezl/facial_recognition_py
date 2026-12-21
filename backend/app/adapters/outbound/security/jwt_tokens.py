"""JWT (python-jose) implementation of the TokenService port."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import Protocol

from jose import JWTError, jwt

from app.domain.entities import User
from app.domain.errors import InvalidTokenError


class _Now(Protocol):
    def now(self) -> datetime: ...


class _UtcClock:
    def now(self) -> datetime:
        return datetime.now(UTC)


class JwtTokenService:
    def __init__(
        self,
        secret_key: str,
        *,
        algorithm: str = "HS256",
        expire_minutes: int = 60,
        clock: _Now | None = None,
    ):
        self._secret_key = secret_key
        self._algorithm = algorithm
        self._expire = timedelta(minutes=expire_minutes)
        self._clock = clock or _UtcClock()

    def issue(self, user: User) -> str:
        payload = {
            "user_id": user.user_id,
            "name": user.name,
            "email": user.email,
            "role": user.role.name if user.role else None,
            "exp": self._clock.now() + self._expire,
        }
        return jwt.encode(payload, self._secret_key, algorithm=self._algorithm)

    def decode(self, token: str) -> dict:
        try:
            claims = jwt.decode(token, self._secret_key, algorithms=[self._algorithm])
        except JWTError as error:
            raise InvalidTokenError() from error
        if claims.get("user_id") is None:
            raise InvalidTokenError()
        return claims
