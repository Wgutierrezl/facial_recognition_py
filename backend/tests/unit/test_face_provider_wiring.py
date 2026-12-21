"""FACE_PROVIDER selects the FaceRecognizer adapter in the composition root."""

from pathlib import Path

import pytest
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

from app.adapters.outbound.aws.rekognition import RekognitionFaceRecognizer
from app.adapters.outbound.opencv.face_recognizer import OpenCvFaceRecognizer
from app.config.container import Container, UnconfiguredFaceRecognizer, build_face_recognizer
from app.config.settings import BACKEND_DIR, Settings


def make(**values):
    values.setdefault("jwt_secret_key", "s")
    values.setdefault("database_url", "sqlite://")
    return Settings(_env_file=None, **values)


@pytest.fixture(autouse=True)
def clean_env(monkeypatch):
    for name in ("FACE_PROVIDER", "REKOGNITION_COLLECTION_ID", "OPENCV_DETECTOR_MODEL_PATH",
                 "OPENCV_RECOGNIZER_MODEL_PATH", "OPENCV_COSINE_THRESHOLD"):
        monkeypatch.delenv(name, raising=False)


def test_opencv_settings_defaults():
    settings = make()

    assert settings.opencv_detector_model_path == (
        BACKEND_DIR / "models" / "face_detection_yunet_2023mar.onnx"
    )
    assert settings.opencv_recognizer_model_path == (
        BACKEND_DIR / "models" / "face_recognition_sface_2021dec.onnx"
    )
    assert settings.opencv_cosine_threshold == 0.363


def test_opencv_settings_are_read_from_environment(monkeypatch):
    monkeypatch.setenv("OPENCV_DETECTOR_MODEL_PATH", "/m/det.onnx")
    monkeypatch.setenv("OPENCV_RECOGNIZER_MODEL_PATH", "/m/rec.onnx")
    monkeypatch.setenv("OPENCV_COSINE_THRESHOLD", "0.5")

    settings = make()

    assert settings.opencv_detector_model_path == Path("/m/det.onnx")
    assert settings.opencv_recognizer_model_path == Path("/m/rec.onnx")
    assert settings.opencv_cosine_threshold == 0.5


def test_rekognition_stays_the_default_provider():
    assert isinstance(
        build_face_recognizer(make(rekognition_collection_id="c")), RekognitionFaceRecognizer
    )
    assert isinstance(build_face_recognizer(make()), UnconfiguredFaceRecognizer)


def test_opencv_provider_builds_the_opencv_adapter_with_configured_paths(tmp_path):
    detector = tmp_path / "det.onnx"
    recognizer = build_face_recognizer(
        make(face_provider="opencv", opencv_detector_model_path=detector,
             opencv_recognizer_model_path=tmp_path / "rec.onnx")
    )

    assert isinstance(recognizer, OpenCvFaceRecognizer)
    with pytest.raises(RuntimeError, match=str(detector)):
        recognizer.ensure_ready()


def test_container_stores_opencv_embeddings_in_its_own_database():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    container = Container(make(face_provider="opencv"), engine=engine)
    container.init_database()

    assert isinstance(container.face_recognizer, OpenCvFaceRecognizer)
    assert container.reset_face_gallery().execute() is False  # empty face_embeddings table
