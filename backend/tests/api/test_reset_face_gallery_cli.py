"""The face gallery is reset only from the server, with `python -m app.reset_face_gallery`."""

import os

import pytest
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

from app import reset_face_gallery
from app.config.container import Container
from app.config.settings import Settings
from tests.fakes import FakeFaceRecognizer


@pytest.fixture
def faces():
    return FakeFaceRecognizer()


@pytest.fixture
def container(faces):
    settings = Settings(_env_file=None, jwt_secret_key=os.environ["JWT_SECRET_KEY"])
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    return Container(settings, engine=engine, face_recognizer=faces)


def test_reset_without_confirmation_changes_nothing(container, faces, capsys):
    faces.ensure_ready()

    with pytest.raises(SystemExit) as exit_info:
        reset_face_gallery.main([], container=container)

    assert exit_info.value.code == 2
    assert "--yes" in capsys.readouterr().err
    assert faces.collection is True


def test_reset_with_confirmation_empties_the_gallery(container, faces, capsys):
    faces.ensure_ready()

    exit_code = reset_face_gallery.main(["--yes"], container=container)

    assert exit_code == 0
    assert capsys.readouterr().out.strip() == (
        "Face gallery reset. Registered users must enroll their face again."
    )
    assert faces.collection is False


def test_reset_of_an_empty_gallery_says_so(container, capsys):
    exit_code = reset_face_gallery.main(["--yes"], container=container)

    assert exit_code == 0
    assert capsys.readouterr().out.strip() == "The face gallery was already empty."


def test_reset_with_an_unavailable_face_provider_fails_without_a_traceback(capsys):
    settings = Settings(
        _env_file=None,
        jwt_secret_key=os.environ["JWT_SECRET_KEY"],
        face_provider="rekognition",
        rekognition_collection_id=None,
    )
    container = Container(settings, engine=create_engine("sqlite://"))

    exit_code = reset_face_gallery.main(["--yes"], container=container)

    assert exit_code == 1
    assert capsys.readouterr().err.strip() == (
        "error: Face recognition is not available: "
        "REKOGNITION_COLLECTION_ID environment variable is not set"
    )
