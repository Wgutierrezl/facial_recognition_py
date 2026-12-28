"""SQLAlchemy ORM models. Table and column definitions match the legacy schema."""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import (
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    LargeBinary,
    String,
    Time,
)
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()


class RoleModel(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, index=True, nullable=False)


class AreaModel(Base):
    __tablename__ = "areas"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(500), unique=True, index=True, nullable=False)


class PlaceModel(Base):
    __tablename__ = "places"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    latitude = Column(String(100), nullable=False)
    longitude = Column(String(100), nullable=False)
    radius_meters = Column(Integer, default=50)


class UserModel(Base):
    __tablename__ = "users"

    user_id = Column(String(100), primary_key=True, default=lambda: str(uuid4()))
    name = Column(String(100), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    password_hash = Column(String(100), nullable=True)
    role_id = Column(Integer, ForeignKey("roles.id"))
    area_id = Column(Integer, ForeignKey("areas.id"))
    place_id = Column(Integer, ForeignKey("places.id"))
    face_id = Column(String(100), unique=True, nullable=False)

    role = relationship(RoleModel)
    area = relationship(AreaModel)
    place = relationship(PlaceModel)


class AttendanceModel(Base):
    __tablename__ = "attendance"

    id = Column(Integer, primary_key=True)
    user_id = Column(String(100), ForeignKey("users.user_id"), nullable=False)
    place_id = Column(Integer, ForeignKey("places.id"), nullable=False)
    work_date = Column(Date, nullable=False)
    entry_time = Column(Time, nullable=False)
    exit_time = Column(Time, nullable=True)
    total_hours = Column(Float, nullable=True)
    face_verified = Column(String(100), default="yes")

    user = relationship(UserModel)
    place = relationship(PlaceModel)


class FaceEmbeddingModel(Base):
    """Face embeddings of the local OpenCV face recognizer (FACE_PROVIDER=opencv)."""

    __tablename__ = "face_embeddings"

    face_id = Column(String(36), primary_key=True)
    external_id = Column(String(100), nullable=False)
    embedding = Column(LargeBinary, nullable=False)  # float32 vector, native byte order
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(UTC))


class AppSettingModel(Base):
    """Organization-wide settings, one row per key (for example ``time_format``)."""

    __tablename__ = "app_settings"

    key = Column(String(100), primary_key=True)
    value = Column(String(500), nullable=False)
