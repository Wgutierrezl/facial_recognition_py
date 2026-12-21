"""Contract tests for /health and /api/rekognition (characterized at baseline e8581f5)."""

from tests.api.helpers import admin_headers


def test_health(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_create_collection(client, faces):
    response = client.post("/api/rekognition/createCollection", headers=admin_headers())

    assert response.status_code == 200
    assert response.json() == {"message": "collection created", "status": True}
    assert faces.collection_exists()


def test_delete_collection(client, faces):
    client.post("/api/rekognition/createCollection", headers=admin_headers())

    response = client.delete("/api/rekognition/deleteCollection", headers=admin_headers())

    assert response.status_code == 200
    assert response.json() == {"message": "collection delete correctly", "status": True}
    assert not faces.collection_exists()


def test_delete_missing_collection_still_reports_success(client):
    response = client.delete("/api/rekognition/deleteCollection", headers=admin_headers())

    assert response.status_code == 200
    assert response.json() == {"message": "collection delete correctly", "status": True}
