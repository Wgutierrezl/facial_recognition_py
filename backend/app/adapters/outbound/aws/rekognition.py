"""AWS Rekognition implementation of the FaceRecognizer port."""

from __future__ import annotations

from collections.abc import Callable, Sequence
from typing import Any

from botocore.exceptions import BotoCoreError, ClientError

from app.domain.errors import MultiPhotoEnrollmentNotSupportedError, NoFaceDetectedError

_AWS_ERRORS = (BotoCoreError, ClientError)


def _default_client_factory(service: str, region_name: str | None = None) -> Any:
    import boto3

    return boto3.client(service, region_name=region_name)


class RekognitionFaceRecognizer:
    """Face gallery backed by one Rekognition collection.

    The boto3 client is created on first use so the application can start
    (and be tested) without AWS credentials.
    """

    # Each IndexFaces call creates its own FaceId while a user keeps one, so
    # extra photos would need Rekognition user vectors (not implemented).
    supports_extra_images = False

    def __init__(
        self,
        collection_id: str,
        region_name: str | None = None,
        *,
        threshold: float = 80,
        client_factory: Callable[..., Any] = _default_client_factory,
    ):
        self._collection_id = collection_id
        self._region_name = region_name
        self._threshold = threshold
        self._client_factory = client_factory
        self._client: Any = None

    @property
    def client(self) -> Any:
        if self._client is None:
            self._client = self._client_factory("rekognition", region_name=self._region_name)
        return self._client

    def ensure_ready(self) -> None:
        """Create the collection if it does not exist."""
        try:
            self.client.create_collection(CollectionId=self._collection_id)
        except self.client.exceptions.ResourceAlreadyExistsException:
            pass
        except _AWS_ERRORS as error:
            raise RuntimeError(f"Error creando colección: {error}") from error

    def reset(self) -> bool:
        """Delete the collection (and every face in it)."""
        try:
            self.client.delete_collection(CollectionId=self._collection_id)
            return True
        except self.client.exceptions.ResourceNotFoundException:
            return False
        except _AWS_ERRORS as error:
            raise RuntimeError(f"Error eliminando colección: {error}") from error

    def index_face(
        self, image: bytes, external_id: str, extra_images: Sequence[bytes] = ()
    ) -> str:
        if extra_images:
            raise MultiPhotoEnrollmentNotSupportedError()
        try:
            response = self.client.index_faces(
                CollectionId=self._collection_id,
                Image={"Bytes": image},
                ExternalImageId=external_id,
                DetectionAttributes=[],
            )
        except _AWS_ERRORS as error:
            raise RuntimeError(f"Error indexando rostro: {error}") from error

        if not response["FaceRecords"]:
            raise NoFaceDetectedError()
        return response["FaceRecords"][0]["Face"]["FaceId"]

    def search_face(self, image: bytes) -> str | None:
        try:
            response = self.client.search_faces_by_image(
                CollectionId=self._collection_id,
                Image={"Bytes": image},
                FaceMatchThreshold=self._threshold,
                MaxFaces=1,
            )
        except _AWS_ERRORS as error:
            raise RuntimeError(f"Error buscando rostro: {error}") from error

        if response["FaceMatches"]:
            return response["FaceMatches"][0]["Face"]["FaceId"]
        return None
