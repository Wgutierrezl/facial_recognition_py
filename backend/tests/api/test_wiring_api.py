"""Composition-root behavior visible through HTTP (configuration, CORS, startup)."""


import os

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect
from sqlalchemy.pool import StaticPool

from app.adapters.inbound.http.api import create_api
from app.adapters.outbound.aws.rekognition import RekognitionFaceRecognizer
from app.adapters.outbound.opencv.face_recognizer import OpenCvFaceRecognizer
from app.config.container import Container, UnconfiguredFaceRecognizer, build_face_recognizer
from app.config.settings import Settings
from tests.api.helpers import admin_headers, register_user, seed_catalog


def build_client(**settings_values):
    settings = Settings(
        _env_file=None, jwt_secret_key=os.environ["JWT_SECRET_KEY"], **settings_values
    )
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    container = Container(settings, engine=engine)
    return TestClient(create_api(container, settings.cors_origin_list)), container, engine


def test_startup_creates_tables():
    client, _, engine = build_client()

    with client:
        assert {"roles", "areas", "places", "users", "attendance"} <= set(
            inspect(engine).get_table_names()
        )


def test_missing_collection_id_fails_only_face_features():
    client, container, _ = build_client(rekognition_collection_id=None)

    with client:
        assert isinstance(container.face_recognizer, UnconfiguredFaceRecognizer)
        catalog = seed_catalog(client)
        response = register_user(client, catalog, "alice")
        collection = client.post("/api/rekognition/createCollection", headers=admin_headers())

    assert response.status_code == 500
    assert response.json() == {
        "detail": "Internal Server Error (): "
        "REKOGNITION_COLLECTION_ID environment variable is not set"
    }
    assert collection.status_code == 400


def test_cors_origins_come_from_settings():
    client, _, _ = build_client(environment="production", cors_origins="https://app.example")

    with client:
        allowed = client.options(
            "/health",
            headers={"Origin": "https://app.example", "Access-Control-Request-Method": "GET"},
        )
        denied = client.options(
            "/health",
            headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "GET"},
        )

    assert allowed.headers["access-control-allow-origin"] == "https://app.example"
    assert "access-control-allow-origin" not in denied.headers


def test_face_provider_selects_the_adapter():
    rekognition = build_face_recognizer(
        Settings(_env_file=None, jwt_secret_key="s", rekognition_collection_id="c")
    )
    opencv = build_face_recognizer(
        Settings(_env_file=None, jwt_secret_key="s", face_provider="opencv")
    )

    assert isinstance(rekognition, RekognitionFaceRecognizer)
    assert isinstance(opencv, OpenCvFaceRecognizer)
