"""Application settings, read from environment variables (and an optional .env file)."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal
from urllib.parse import quote_plus

from pydantic import AliasChoices, Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", extra="ignore", populate_by_name=True
    )

    environment: str = "development"

    # Database. DATABASE_URL wins; otherwise development uses SQLite and any
    # other environment builds a MySQL URL from the DATABASE_* parts.
    database_url: str | None = None
    sqlite_path: Path = BACKEND_DIR / "recognition.db"
    database_host: str | None = None
    database_port: int = 3306
    database_user: str = "admin"
    database_password: str | None = None
    database_name: str = "rekognition"
    database_ssl_ca: Path | None = BACKEND_DIR / "certs" / "global-bundle.pem"

    @field_validator("database_ssl_ca", mode="before")
    @classmethod
    def _empty_ssl_ca_disables_custom_ca(cls, value: object) -> object:
        return None if value == "" else value

    # Security
    jwt_secret_key: str
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60

    # Face recognition. FACE_PROVIDER selects the FaceRecognizer adapter.
    face_provider: Literal["rekognition", "opencv"] = "rekognition"

    # AWS Rekognition adapter. Region None lets boto3 resolve it.
    rekognition_collection_id: str | None = None
    rekognition_face_match_threshold: float = 80
    rekognition_region: str | None = Field(
        default=None,
        validation_alias=AliasChoices(
            "rekognition_region", "REKOGNITION_REGION", "AWS_REGION", "AWS_DEFAULT_REGION"
        ),
    )

    # Local OpenCV adapter (YuNet detection + SFace embeddings). Download the
    # models with scripts/download_opencv_models.sh.
    opencv_detector_model_path: Path = (
        BACKEND_DIR / "models" / "face_detection_yunet_2023mar.onnx"
    )
    opencv_recognizer_model_path: Path = (
        BACKEND_DIR / "models" / "face_recognition_sface_2021dec.onnx"
    )
    opencv_cosine_threshold: float = 0.363

    # Registration photos. PHOTO_STORAGE selects the PhotoStorage adapter:
    # "local" keeps files in PHOTO_STORAGE_DIR; "s3" uses an S3-compatible bucket
    # (AWS S3, Cloudflare R2, Supabase Storage, Backblaze B2) with credentials
    # from boto3's standard chain. S3_ENDPOINT_URL is empty for AWS itself.
    photo_storage: Literal["local", "s3"] = "local"
    photo_storage_dir: Path = BACKEND_DIR / "data" / "photos"
    s3_bucket: str | None = None
    s3_endpoint_url: str | None = None
    s3_region: str | None = None

    @field_validator("s3_endpoint_url", "s3_region", mode="before")
    @classmethod
    def _empty_means_unset(cls, value: object) -> object:
        return None if value == "" else value

    # Comma-separated list. Empty means "*" in development and no origins elsewhere.
    cors_origins: str = ""

    @property
    def is_development(self) -> bool:
        return self.environment == "development"

    @property
    def sqlalchemy_url(self) -> str:
        if self.database_url:
            return self.database_url
        if self.is_development:
            return f"sqlite:///{self.sqlite_path}"
        if not self.database_host:
            raise ValueError("DATABASE_HOST environment variable is not set")
        if self.database_password is None:
            raise ValueError("DATABASE_PASSWORD environment variable is not set")
        return (
            f"mysql+pymysql://{self.database_user}:{quote_plus(self.database_password)}"
            f"@{self.database_host}:{self.database_port}/{self.database_name}"
        )

    @property
    def cors_origin_list(self) -> list[str]:
        origins = [o.strip() for o in self.cors_origins.split(",") if o.strip()]
        if origins:
            return origins
        return ["*"] if self.is_development else []


@lru_cache
def get_settings() -> Settings:
    return Settings()
