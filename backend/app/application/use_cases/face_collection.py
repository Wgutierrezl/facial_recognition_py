"""Administration of the face gallery (Rekognition collection or local store)."""

from __future__ import annotations

from app.application.ports import FaceRecognizer


class ManageFaceCollection:
    def __init__(self, faces: FaceRecognizer):
        self._faces = faces

    def create(self) -> None:
        self._faces.ensure_ready()

    def delete(self) -> bool:
        return self._faces.reset()
