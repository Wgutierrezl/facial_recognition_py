"""PhotoStorage adapters: a local directory or an S3-compatible bucket."""

from __future__ import annotations

import re

# User ids are UUIDs. Anything else could escape the photo directory or the
# bucket prefix, so it is never turned into a path or object key.
_SAFE_USER_ID = re.compile(r"[A-Za-z0-9_-]{1,100}")


def is_safe_user_id(user_id: str) -> bool:
    return _SAFE_USER_ID.fullmatch(user_id) is not None


def ensure_safe_user_id(user_id: str) -> str:
    if not is_safe_user_id(user_id):
        raise ValueError(f"Unsafe user id for photo storage: {user_id!r}")
    return user_id
