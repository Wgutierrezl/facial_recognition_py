"""Administration of the face gallery (Rekognition collection or local store)."""

from __future__ import annotations

from app.application.ports import FaceRecognizer


class ResetFaceGallery:
    """Delete every registered face. Users keep their accounts but cannot use
    face login or check-in until their face is enrolled again."""

    def __init__(self, faces: FaceRecognizer):
        self._faces = faces

    def execute(self) -> bool:
        """Return whether the gallery held anything."""
        return self._faces.reset()
