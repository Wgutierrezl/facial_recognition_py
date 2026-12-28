"""PhotoStorage on the local file system (development default)."""

from __future__ import annotations

import os
from pathlib import Path

from app.adapters.outbound.storage import ensure_safe_user_id, is_safe_user_id
from app.application.dto import StoredPhoto


class LocalPhotoStorage:
    """One file per user (``<user_id>``) plus a sidecar with its media type
    (``<user_id>.content-type``). The directory is created on first save."""

    def __init__(self, directory: Path):
        self._directory = Path(directory)

    def save(self, user_id: str, image: bytes, content_type: str) -> None:
        ensure_safe_user_id(user_id)
        self._directory.mkdir(parents=True, exist_ok=True)
        self._write(self._type_path(user_id), content_type.encode())
        self._write(self._image_path(user_id), image)

    def get(self, user_id: str) -> StoredPhoto | None:
        if not is_safe_user_id(user_id):
            return None
        image_path, type_path = self._image_path(user_id), self._type_path(user_id)
        if not image_path.is_file() or not type_path.is_file():
            return None
        return StoredPhoto(
            image=image_path.read_bytes(), content_type=type_path.read_text().strip()
        )

    def _image_path(self, user_id: str) -> Path:
        return self._directory / user_id

    def _type_path(self, user_id: str) -> Path:
        return self._directory / f"{user_id}.content-type"

    @staticmethod
    def _write(path: Path, data: bytes) -> None:
        # Write a temporary file and rename it, so a reader never sees half a photo.
        temporary = path.with_name(f".{path.name}.tmp")
        temporary.write_bytes(data)
        os.replace(temporary, path)
