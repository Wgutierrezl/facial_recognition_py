"""The bootstrap CLI creates the first admin, who can then use admin-only routes."""

import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

from app import bootstrap_admin
from app.adapters.inbound.http.api import create_api
from app.config.container import Container
from app.config.settings import Settings
from tests.api.helpers import login
from tests.fakes import FakeFaceRecognizer


@pytest.fixture
def container():
    settings = Settings(_env_file=None, jwt_secret_key=os.environ["JWT_SECRET_KEY"])
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    return Container(settings, engine=engine, face_recognizer=FakeFaceRecognizer())


@pytest.fixture
def photo(tmp_path):
    path = tmp_path / "root.jpg"
    path.write_bytes(b"root-face")
    return path


def args(photo, email="root@example.com"):
    return [
        "--name", "root", "--email", email, "--photo", str(photo),
        "--latitude", "6.25", "--longitude", "-75.56",
    ]


def test_cli_creates_an_admin_who_can_use_admin_only_routes(container, photo, capsys):
    exit_code = bootstrap_admin.main(args(photo), container=container, password="root-pass")

    assert exit_code == 0
    assert "Admin created: root@example.com" in capsys.readouterr().out
    with TestClient(create_api(container, [])) as client:
        token = login(client, "root@example.com", "root-pass").json()["token"]
        response = client.post(
            "/api/areas",
            json={"name": "Sales"},
            headers={"Authorization": f"Bearer {token}"},
        )
        places = client.get("/api/places").json()

    assert response.status_code == 201
    assert places == [
        {
            "id": 1,
            "name": "Main office",
            "latitude": "6.25",
            "longitude": "-75.56",
            "radius_meters": 100,
        }
    ]


def test_cli_reads_the_password_from_the_environment(container, photo, monkeypatch):
    monkeypatch.setenv("BOOTSTRAP_ADMIN_PASSWORD", "env-pass")

    assert bootstrap_admin.main(args(photo), container=container) == 0
    with TestClient(create_api(container, [])) as client:
        assert login(client, "root@example.com", "env-pass").status_code == 200


def test_cli_reports_a_registered_email_and_fails(container, photo, capsys):
    bootstrap_admin.main(args(photo), container=container, password="pw")

    exit_code = bootstrap_admin.main(args(photo), container=container, password="pw")

    assert exit_code == 1
    assert capsys.readouterr().err.strip() == "error: A user with this email already exists"


def test_cli_reports_a_missing_photo_and_fails(container, tmp_path, capsys):
    exit_code = bootstrap_admin.main(
        args(tmp_path / "missing.jpg"), container=container, password="pw"
    )

    assert exit_code == 1
    assert "error: photo not found:" in capsys.readouterr().err


def test_cli_reports_an_unavailable_face_provider_without_a_traceback(photo, capsys):
    settings = Settings(
        _env_file=None,
        jwt_secret_key=os.environ["JWT_SECRET_KEY"],
        rekognition_collection_id=None,
    )
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )

    exit_code = bootstrap_admin.main(
        args(photo), container=Container(settings, engine=engine), password="pw"
    )

    assert exit_code == 1
    assert capsys.readouterr().err.strip() == (
        "error: Face recognition is not available: "
        "REKOGNITION_COLLECTION_ID environment variable is not set"
    )


def test_cli_rejects_an_empty_password(container, photo, monkeypatch, capsys):
    monkeypatch.delenv("BOOTSTRAP_ADMIN_PASSWORD", raising=False)
    monkeypatch.setattr(bootstrap_admin, "getpass", lambda prompt: "")

    exit_code = bootstrap_admin.main(args(photo), container=container)

    assert exit_code == 1
    assert capsys.readouterr().err.strip() == "error: the password must not be empty"
