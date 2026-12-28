"""PhotoStorage on an S3-compatible bucket.

Works with AWS S3 and with S3-compatible providers (Cloudflare R2, Supabase
Storage, Backblaze B2, MinIO) through ``endpoint_url``. Credentials come from
boto3's standard chain (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY, profiles,
instance roles); they are never passed in code.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from botocore.exceptions import ClientError

from app.adapters.outbound.storage import ensure_safe_user_id, is_safe_user_id
from app.application.dto import DEFAULT_PHOTO_CONTENT_TYPE, StoredPhoto

KEY_PREFIX = "user-photos/"
_MISSING_OBJECT_CODES = {"NoSuchKey", "404", "NotFound"}


def _default_client_factory(service: str, **options: Any) -> Any:
    import boto3

    return boto3.client(service, **options)


class S3PhotoStorage:
    """One object per user, ``user-photos/<user_id>``, with its ContentType.

    The boto3 client is created on first use so the application can start
    (and be tested) without credentials.
    """

    def __init__(
        self,
        bucket: str,
        *,
        endpoint_url: str | None = None,
        region_name: str | None = None,
        client_factory: Callable[..., Any] = _default_client_factory,
    ):
        self._bucket = bucket
        self._endpoint_url = endpoint_url
        self._region_name = region_name
        self._client_factory = client_factory
        self._client: Any = None

    @property
    def client(self) -> Any:
        if self._client is None:
            self._client = self._client_factory(
                "s3", endpoint_url=self._endpoint_url, region_name=self._region_name
            )
        return self._client

    def save(self, user_id: str, image: bytes, content_type: str) -> None:
        self.client.put_object(
            Bucket=self._bucket,
            Key=KEY_PREFIX + ensure_safe_user_id(user_id),
            Body=image,
            ContentType=content_type,
        )

    def get(self, user_id: str) -> StoredPhoto | None:
        if not is_safe_user_id(user_id):
            return None
        try:
            response = self.client.get_object(Bucket=self._bucket, Key=KEY_PREFIX + user_id)
        except ClientError as error:
            if error.response.get("Error", {}).get("Code") in _MISSING_OBJECT_CODES:
                return None
            raise
        return StoredPhoto(
            image=response["Body"].read(),
            content_type=response.get("ContentType") or DEFAULT_PHOTO_CONTENT_TYPE,
        )
