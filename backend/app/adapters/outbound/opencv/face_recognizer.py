"""Free, local implementation of the FaceRecognizer port.

Detection uses OpenCV YuNet (``cv2.FaceDetectorYN``) and embeddings use SFace
(``cv2.FaceRecognizerSF``); both models come from the official opencv_zoo
(Apache 2.0). Embeddings are kept in a ``FaceEmbeddingStore`` and matched by
cosine similarity, so no image leaves the server and no cloud account is needed.
"""

from __future__ import annotations

import threading
from collections.abc import Callable
from pathlib import Path
from typing import Any, Protocol
from uuid import uuid4

import numpy as np

from app.domain.errors import NoFaceDetectedError

# Cosine similarity at or above this value means "same person" (SFace paper / opencv_zoo).
DEFAULT_COSINE_THRESHOLD = 0.363

# YuNet detection parameters (opencv_zoo defaults).
_DETECTOR_SCORE_THRESHOLD = 0.9
_DETECTOR_NMS_THRESHOLD = 0.3
_DETECTOR_TOP_K = 5000

_EMBEDDING_DTYPE = np.float32


class FaceEmbeddingStore(Protocol):
    """Persistence for face embeddings (float32 bytes) keyed by face id."""

    def add(self, face_id: str, external_id: str, embedding: bytes) -> None: ...
    def all(self) -> list[tuple[str, bytes]]: ...

    def clear(self) -> int:
        """Delete every embedding and return how many were deleted."""


def _create_detector(model_path: str) -> Any:
    import cv2

    return cv2.FaceDetectorYN.create(
        model_path,
        "",
        (320, 320),
        _DETECTOR_SCORE_THRESHOLD,
        _DETECTOR_NMS_THRESHOLD,
        _DETECTOR_TOP_K,
    )


def _create_recognizer(model_path: str) -> Any:
    import cv2

    return cv2.FaceRecognizerSF.create(model_path, "")


def _decode_image(image: bytes) -> np.ndarray | None:
    """Decode JPEG/PNG/... bytes to a BGR array, or None when they are not an image."""
    import cv2

    if not image:
        return None
    return cv2.imdecode(np.frombuffer(image, dtype=np.uint8), cv2.IMREAD_COLOR)


class OpenCvFaceRecognizer:
    """Face gallery backed by YuNet + SFace and an embedding store.

    Models are loaded on first use (or by ``ensure_ready``), so the API can
    start without them; only face features fail, with an explicit message.
    The cv2 objects are stateful (input size), so calls are serialized.
    """

    def __init__(
        self,
        store: FaceEmbeddingStore,
        *,
        detector_model_path: str | Path,
        recognizer_model_path: str | Path,
        cosine_threshold: float = DEFAULT_COSINE_THRESHOLD,
        detector_factory: Callable[[str], Any] = _create_detector,
        recognizer_factory: Callable[[str], Any] = _create_recognizer,
        image_decoder: Callable[[bytes], np.ndarray | None] = _decode_image,
    ):
        self._store = store
        self._detector_model_path = Path(detector_model_path)
        self._recognizer_model_path = Path(recognizer_model_path)
        self._threshold = cosine_threshold
        self._detector_factory = detector_factory
        self._recognizer_factory = recognizer_factory
        self._decode = image_decoder
        self._detector: Any = None
        self._recognizer: Any = None
        self._lock = threading.RLock()

    def ensure_ready(self) -> None:
        """Load both models. Raises RuntimeError naming any missing model file."""
        with self._lock:
            if self._detector is not None and self._recognizer is not None:
                return
            missing = [
                str(path)
                for path in (self._detector_model_path, self._recognizer_model_path)
                if not path.is_file()
            ]
            if missing:
                raise RuntimeError(
                    "OpenCV face model file(s) not found: "
                    + ", ".join(missing)
                    + ". Run backend/scripts/download_opencv_models.sh or set "
                    "OPENCV_DETECTOR_MODEL_PATH / OPENCV_RECOGNIZER_MODEL_PATH."
                )
            self._detector = self._detector_factory(str(self._detector_model_path))
            self._recognizer = self._recognizer_factory(str(self._recognizer_model_path))

    def reset(self) -> bool:
        return self._store.clear() > 0

    def index_face(self, image: bytes, external_id: str) -> str:
        embedding = self._embed(image)
        if embedding is None:
            raise NoFaceDetectedError()
        face_id = str(uuid4())
        self._store.add(face_id, external_id, embedding.tobytes())
        return face_id

    def search_face(self, image: bytes) -> str | None:
        embedding = self._embed(image)
        if embedding is None:
            return None
        gallery = self._store.all()
        if not gallery:
            return None

        face_ids = [face_id for face_id, _ in gallery]
        matrix = np.stack([np.frombuffer(raw, dtype=_EMBEDDING_DTYPE) for _, raw in gallery])
        norms = np.linalg.norm(matrix, axis=1) * np.linalg.norm(embedding)
        scores = (matrix @ embedding) / np.maximum(norms, 1e-12)
        best = int(np.argmax(scores))
        return face_ids[best] if scores[best] >= self._threshold else None

    def _embed(self, image: bytes) -> np.ndarray | None:
        """Embedding of the largest face in the image, or None when there is no face."""
        self.ensure_ready()
        pixels = self._decode(image)
        if pixels is None:
            return None
        height, width = pixels.shape[:2]
        with self._lock:
            self._detector.setInputSize((width, height))
            _, faces = self._detector.detect(pixels)
            if faces is None or len(faces) == 0:
                return None
            largest = max(faces, key=lambda face: float(face[2]) * float(face[3]))
            aligned = self._recognizer.alignCrop(pixels, largest)
            feature = self._recognizer.feature(aligned)
        return np.asarray(feature, dtype=_EMBEDDING_DTYPE).reshape(-1)
