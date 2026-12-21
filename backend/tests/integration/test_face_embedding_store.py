"""SQLAlchemy face embedding store against an in-memory SQLite database."""

import numpy as np
import pytest
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.adapters.outbound.sqlalchemy.models import Base
from app.adapters.outbound.sqlalchemy.repositories import SqlAlchemyFaceEmbeddingStore


@pytest.fixture
def engine():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    yield engine
    engine.dispose()


@pytest.fixture
def store(engine):
    return SqlAlchemyFaceEmbeddingStore(sessionmaker(bind=engine))


def test_table_has_the_expected_columns(engine):
    columns = {c["name"] for c in inspect(engine).get_columns("face_embeddings")}

    assert columns == {"face_id", "external_id", "embedding", "created_at"}


def test_add_and_read_back_embeddings_byte_for_byte(store):
    first = np.array([0.1, 0.2, 0.3], dtype=np.float32).tobytes()
    second = np.array([0.4, 0.5, 0.6], dtype=np.float32).tobytes()

    store.add("face-1", "ext-1", first)
    store.add("face-2", "ext-2", second)

    assert sorted(store.all()) == [("face-1", first), ("face-2", second)]


def test_created_at_is_filled(store, engine):
    store.add("face-1", "ext-1", b"\x00" * 4)

    with engine.connect() as connection:
        created_at = connection.exec_driver_sql(
            "SELECT created_at FROM face_embeddings"
        ).scalar_one()

    assert created_at is not None


def test_clear_deletes_everything_and_returns_the_count(store):
    store.add("face-1", "ext-1", b"\x00" * 4)
    store.add("face-2", "ext-2", b"\x00" * 4)

    assert store.clear() == 2
    assert store.all() == []
    assert store.clear() == 0
