import pytest

from app.config import container
from app.config.container import build_engine
from app.config.settings import Settings


def _mysql_settings(ssl_ca):
    return Settings(
        _env_file=None,
        jwt_secret_key="s",
        environment="production",
        database_url=None,  # conftest sets DATABASE_URL=sqlite:// globally
        database_host="db.example.com",
        database_password="p",
        database_ssl_ca=ssl_ca,
    )


def test_missing_ssl_ca_file_fails_fast(tmp_path):
    missing = tmp_path / "missing.pem"

    with pytest.raises(FileNotFoundError, match="missing.pem"):
        build_engine(_mysql_settings(missing))


@pytest.fixture
def captured(monkeypatch):
    calls = {}

    def fake_create_engine(url, **kwargs):
        calls["url"] = url
        calls.update(kwargs)
        return object()

    monkeypatch.setattr(container, "create_engine", fake_create_engine)
    return calls


def test_existing_ssl_ca_is_passed_to_the_driver(tmp_path, captured):
    ca = tmp_path / "ca.pem"
    ca.write_text("cert")

    build_engine(_mysql_settings(ca))

    assert captured["connect_args"]["ssl"] == {"ca": str(ca)}


def test_ssl_can_be_disabled_explicitly(captured):
    build_engine(_mysql_settings(None))

    assert "ssl" not in captured["connect_args"]


def test_empty_ssl_ca_env_value_means_no_custom_ca(monkeypatch, captured):
    monkeypatch.setenv("DATABASE_SSL_CA", "")
    settings = Settings(
        _env_file=None,
        jwt_secret_key="s",
        environment="production",
        database_url=None,
        database_host="db.example.com",
        database_password="p",
    )

    build_engine(settings)

    assert settings.database_ssl_ca is None
    assert "ssl" not in captured["connect_args"]
