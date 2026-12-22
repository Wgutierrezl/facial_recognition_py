"""The demo seed CLI fills a development database so the app is not empty."""

import os

import pytest
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

from app import seed_demo
from app.config.container import Container
from app.config.settings import Settings
from tests.fakes import FakeFaceRecognizer


def container_for(environment):
    settings = Settings(
        _env_file=None, jwt_secret_key=os.environ["JWT_SECRET_KEY"], environment=environment
    )
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    return Container(settings, engine=engine, face_recognizer=FakeFaceRecognizer())


def test_seed_cli_fills_a_development_database(capsys):
    container = container_for("development")

    assert seed_demo.main([], container=container, password="demo-pass") == 0

    with container.session_factory() as session:
        employees = [u for u in container.user_queries(session).list() if u.role.name == "employee"]
    assert len(employees) == len(seed_demo.DEMO_EMPLOYEES)
    assert "employees" in capsys.readouterr().out


@pytest.mark.parametrize("environment", ["production", "staging"])
def test_seed_cli_refuses_outside_development(environment, capsys):
    container = container_for(environment)

    assert seed_demo.main([], container=container, password="demo-pass") == 1
    assert "only runs in development" in capsys.readouterr().err
