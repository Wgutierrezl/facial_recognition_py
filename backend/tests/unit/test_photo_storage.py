"""Photo storage adapters: local directory and S3-compatible buckets."""

import pytest
from botocore.exceptions import ClientError

from app.adapters.outbound.storage.local import LocalPhotoStorage
from app.adapters.outbound.storage.s3 import S3PhotoStorage
from app.application.dto import StoredPhoto
from app.config.container import Container, build_photo_storage
from app.config.settings import BACKEND_DIR, Settings

# --- LocalPhotoStorage ------------------------------------------------------


def test_local_storage_saves_and_reads_a_photo_with_its_content_type(tmp_path):
    storage = LocalPhotoStorage(tmp_path / "photos")

    storage.save("user-1", b"\x89PNG-bytes", "image/png")

    assert storage.get("user-1") == StoredPhoto(image=b"\x89PNG-bytes", content_type="image/png")


def test_local_storage_replaces_the_previous_photo(tmp_path):
    storage = LocalPhotoStorage(tmp_path)

    storage.save("user-1", b"first", "image/jpeg")
    storage.save("user-1", b"second", "image/png")

    assert storage.get("user-1") == StoredPhoto(image=b"second", content_type="image/png")


def test_local_storage_without_a_photo_returns_none(tmp_path):
    assert LocalPhotoStorage(tmp_path).get("ghost") is None


@pytest.mark.parametrize("user_id", ["..", "../secret", "a/b", "", "a b"])
def test_local_storage_never_leaves_its_directory(tmp_path, user_id):
    storage = LocalPhotoStorage(tmp_path / "photos")
    (tmp_path / "secret").write_bytes(b"not a photo")

    assert storage.get(user_id) is None
    with pytest.raises(ValueError):
        storage.save(user_id, b"x", "image/jpeg")


# --- S3PhotoStorage ---------------------------------------------------------


class _Body:
    def __init__(self, data: bytes):
        self._data = data

    def read(self) -> bytes:
        return self._data


class FakeS3Client:
    def __init__(self, error_code: str | None = None):
        self.objects: dict[tuple[str, str], tuple[bytes, str]] = {}
        self.error_code = error_code

    def put_object(self, *, Bucket, Key, Body, ContentType):  # noqa: N803 (boto3 names)
        self.objects[(Bucket, Key)] = (Body, ContentType)

    def get_object(self, *, Bucket, Key):  # noqa: N803 (boto3 names)
        if self.error_code:
            raise ClientError({"Error": {"Code": self.error_code}}, "GetObject")
        if (Bucket, Key) not in self.objects:
            raise ClientError({"Error": {"Code": "NoSuchKey"}}, "GetObject")
        body, content_type = self.objects[(Bucket, Key)]
        return {"Body": _Body(body), "ContentType": content_type}


def s3_storage(client, **kwargs):
    calls = []

    def factory(service, **options):
        calls.append((service, options))
        return client

    return S3PhotoStorage("photos-bucket", client_factory=factory, **kwargs), calls


def test_s3_storage_puts_the_photo_under_the_user_key_with_its_content_type():
    client = FakeS3Client()
    storage, _ = s3_storage(client)

    storage.save("user-1", b"jpeg-bytes", "image/jpeg")

    assert client.objects == {
        ("photos-bucket", "user-photos/user-1"): (b"jpeg-bytes", "image/jpeg")
    }
    assert storage.get("user-1") == StoredPhoto(image=b"jpeg-bytes", content_type="image/jpeg")


@pytest.mark.parametrize("code", ["NoSuchKey", "404", "NotFound"])
def test_s3_storage_returns_none_when_the_object_does_not_exist(code):
    storage, _ = s3_storage(FakeS3Client(error_code=code))

    assert storage.get("user-1") is None


def test_s3_storage_raises_other_errors():
    storage, _ = s3_storage(FakeS3Client(error_code="AccessDenied"))

    with pytest.raises(ClientError):
        storage.get("user-1")


def test_s3_storage_passes_endpoint_and_region_to_the_client_lazily():
    storage, calls = s3_storage(
        FakeS3Client(), endpoint_url="https://account.r2.cloudflarestorage.com", region_name="auto"
    )
    assert calls == []  # no client (and no credentials) needed until first use

    storage.get("user-1")

    assert calls == [
        ("s3", {"endpoint_url": "https://account.r2.cloudflarestorage.com", "region_name": "auto"})
    ]


def test_s3_storage_rejects_unsafe_user_ids():
    storage, _ = s3_storage(FakeS3Client())

    assert storage.get("../x") is None
    with pytest.raises(ValueError):
        storage.save("../x", b"x", "image/jpeg")


# --- Settings and wiring ----------------------------------------------------


def make(**overrides):
    return Settings(_env_file=None, jwt_secret_key="k", **overrides)


def test_photo_storage_defaults_to_a_local_directory(monkeypatch):
    monkeypatch.delenv("PHOTO_STORAGE_DIR", raising=False)
    settings = make()

    assert settings.photo_storage == "local"
    assert settings.photo_storage_dir == BACKEND_DIR / "data" / "photos"
    assert isinstance(build_photo_storage(settings), LocalPhotoStorage)


def test_photo_storage_settings_are_read_from_environment(monkeypatch):
    monkeypatch.setenv("PHOTO_STORAGE", "s3")
    monkeypatch.setenv("S3_BUCKET", "faces")
    monkeypatch.setenv("S3_ENDPOINT_URL", "https://example.supabase.co/storage/v1/s3")
    monkeypatch.setenv("S3_REGION", "us-east-1")

    settings = make()

    assert settings.photo_storage == "s3"
    assert settings.s3_bucket == "faces"
    assert settings.s3_endpoint_url == "https://example.supabase.co/storage/v1/s3"
    assert settings.s3_region == "us-east-1"
    assert isinstance(build_photo_storage(settings), S3PhotoStorage)


def test_s3_photo_storage_without_a_bucket_fails_fast():
    with pytest.raises(ValueError, match="S3_BUCKET environment variable is not set"):
        build_photo_storage(make(photo_storage="s3", s3_bucket=""))


def test_container_uses_the_injected_photo_storage(tmp_path):
    storage = LocalPhotoStorage(tmp_path)

    container = Container(make(database_url="sqlite://"), photo_storage=storage)

    assert container.photo_storage is storage
