"""Argon2 implementation of the PasswordHasher port (passlib, legacy-compatible hashes)."""

from __future__ import annotations

from passlib.context import CryptContext


class Argon2PasswordHasher:
    def __init__(self):
        self._context = CryptContext(schemes=["argon2"], deprecated="auto")

    def hash(self, password: str) -> str:
        return self._context.hash(password)

    def verify(self, password: str, hashed: str | None) -> bool:
        if not hashed:
            return False
        return self._context.verify(password, hashed)
