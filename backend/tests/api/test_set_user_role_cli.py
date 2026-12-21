"""Admins can only be demoted from the server, with `python -m app.set_user_role`."""

import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

from app import bootstrap_admin, set_user_role
from app.adapters.inbound.http.api import create_api
from app.config.container import Container
from app.config.settings import Settings
from tests.api.helpers import login
from tests.fakes import FakeFaceRecognizer


@pytest.fixture
def container(tmp_path):
    settings = Settings(_env_file=None, jwt_secret_key=os.environ["JWT_SECRET_KEY"])
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    container = Container(settings, engine=engine, face_recognizer=FakeFaceRecognizer())
    for name in ("root", "ops"):
        photo = tmp_path / f"{name}.jpg"
        photo.write_bytes(f"{name}-face".encode())
        exit_code = bootstrap_admin.main(
            [
                "--name", name, "--email", f"{name}@example.com", "--photo", str(photo),
                "--latitude", "6.25", "--longitude", "-75.56",
            ],
            container=container,
            password="pw",
        )
        assert exit_code == 0
    return container


def role_at_login(container, email):
    with TestClient(create_api(container, [])) as client:
        return login(client, email, "pw").json()["role"]


def test_cli_demotes_an_admin_while_another_admin_remains(container, capsys):
    exit_code = set_user_role.main(
        ["--email", "root@example.com", "--role", "employee"], container=container
    )

    assert exit_code == 0
    assert capsys.readouterr().out.strip() == "root@example.com is now employee"
    assert role_at_login(container, "root@example.com") == "employee"


def test_cli_never_demotes_the_last_admin(container, capsys):
    set_user_role.main(["--email", "ops@example.com", "--role", "employee"], container=container)
    capsys.readouterr()

    exit_code = set_user_role.main(
        ["--email", "root@example.com", "--role", "employee"], container=container
    )

    assert exit_code == 1
    assert capsys.readouterr().err.strip() == "error: The last admin cannot lose the admin role"
    assert role_at_login(container, "root@example.com") == "admin"


@pytest.mark.parametrize(
    ("argv", "message"),
    [
        (["--email", "ghost@example.com", "--role", "employee"], "error: User not found"),
        (["--email", "root@example.com", "--role", "auditor"], "error: Role not found"),
    ],
)
def test_cli_reports_unknown_user_or_role(container, capsys, argv, message):
    assert set_user_role.main(argv, container=container) == 1
    assert capsys.readouterr().err.strip() == message
