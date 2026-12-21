import pytest
from pydantic import ValidationError

from app.config.settings import Settings


def make(**values):
    values.setdefault("jwt_secret_key", "secret")
    return Settings(_env_file=None, **values)


@pytest.fixture(autouse=True)
def clean_env(monkeypatch):
    for name in (
        "ENVIRONMENT", "DATABASE_URL", "DATABASE_HOST", "DATABASE_PASSWORD", "DATABASE_USER",
        "DATABASE_NAME", "DATABASE_PORT", "CORS_ORIGINS", "JWT_SECRET_KEY", "AWS_REGION",
        "AWS_DEFAULT_REGION", "REKOGNITION_REGION", "REKOGNITION_COLLECTION_ID", "FACE_PROVIDER",
    ):
        monkeypatch.delenv(name, raising=False)


def test_jwt_secret_is_required():
    with pytest.raises(ValidationError):
        Settings(_env_file=None)


def test_development_defaults_to_sqlite_file_and_open_cors():
    settings = make()

    assert settings.environment == "development"
    assert settings.sqlalchemy_url.startswith("sqlite:///")
    assert settings.sqlalchemy_url.endswith("recognition.db")
    assert settings.cors_origin_list == ["*"]


def test_explicit_database_url_wins():
    assert make(database_url="sqlite://").sqlalchemy_url == "sqlite://"


def test_production_builds_mysql_url_from_parts_and_escapes_password():
    settings = make(
        environment="production",
        database_host="db.example.com",
        database_password="p@ss/word",
        database_name="rekognition",
    )

    assert settings.sqlalchemy_url == (
        "mysql+pymysql://admin:p%40ss%2Fword@db.example.com:3306/rekognition"
    )


@pytest.mark.parametrize("missing", ["database_host", "database_password"])
def test_production_requires_host_and_password(missing):
    values = {"database_host": "h", "database_password": "p"}
    values.pop(missing)

    with pytest.raises(ValueError, match=missing.upper()):
        _ = make(environment="production", **values).sqlalchemy_url


def test_production_cors_is_closed_unless_configured():
    assert make(environment="production").cors_origin_list == []
    assert make(
        environment="production", cors_origins="https://a.com, https://b.com"
    ).cors_origin_list == ["https://a.com", "https://b.com"]


def test_values_are_read_from_environment(monkeypatch):
    monkeypatch.setenv("JWT_SECRET_KEY", "from-env")
    monkeypatch.setenv("REKOGNITION_COLLECTION_ID", "faces")
    monkeypatch.setenv("AWS_DEFAULT_REGION", "sa-east-1")

    settings = Settings(_env_file=None)

    assert settings.jwt_secret_key == "from-env"
    assert settings.rekognition_collection_id == "faces"
    assert settings.rekognition_region == "sa-east-1"


def test_rekognition_region_prefers_specific_variable(monkeypatch):
    monkeypatch.setenv("AWS_DEFAULT_REGION", "sa-east-1")
    monkeypatch.setenv("REKOGNITION_REGION", "eu-west-1")

    assert make().rekognition_region == "eu-west-1"


def test_face_provider_defaults_to_rekognition_and_is_validated(monkeypatch):
    assert make().face_provider == "rekognition"
    monkeypatch.setenv("FACE_PROVIDER", "opencv")
    assert make().face_provider == "opencv"
    with pytest.raises(ValidationError):
        make(face_provider="unknown")
