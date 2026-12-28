"""API wiring: real FastAPI app + SQLAlchemy on in-memory SQLite + FakeFaceRecognizer."""

import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

from app.adapters.inbound.http.api import create_api
from app.adapters.outbound.storage.local import LocalPhotoStorage
from app.config.container import Container
from app.config.settings import Settings
from tests.api.helpers import seed_catalog
from tests.fakes import FakeFaceRecognizer


@pytest.fixture
def faces():
    return FakeFaceRecognizer()


@pytest.fixture
def client(faces, tmp_path):
    settings = Settings(_env_file=None, jwt_secret_key=os.environ["JWT_SECRET_KEY"])
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    container = Container(
        settings,
        engine=engine,
        face_recognizer=faces,
        photo_storage=LocalPhotoStorage(tmp_path / "photos"),
    )
    with TestClient(create_api(container, settings.cors_origin_list)) as test_client:
        yield test_client
    engine.dispose()


@pytest.fixture
def catalog(client):
    return seed_catalog(client)
