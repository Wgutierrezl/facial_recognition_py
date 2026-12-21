"""Contract tests for /health and the removed face collection routes."""

import pytest

from tests.api.helpers import admin_headers


def test_health(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("post", "/api/rekognition/createCollection"),
        ("delete", "/api/rekognition/deleteCollection"),
    ],
)
def test_face_collection_routes_were_removed(client, faces, method, path):
    """Registration prepares the gallery; resetting it is the reset_face_gallery command."""
    response = getattr(client, method)(path, headers=admin_headers())

    assert response.status_code == 404
    assert faces.collection is False
