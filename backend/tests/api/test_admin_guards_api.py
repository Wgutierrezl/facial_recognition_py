"""Catalog writes and face collection management are admin-only."""

import pytest

from tests.api.helpers import token_for

ADMIN_ONLY = [
    ("post", "/api/roles/createRole", {"name": "supervisor"}),
    ("post", "/api/areas/createArea", {"name": "Sales"}),
    (
        "post",
        "/api/places/createPlace",
        {"name": "Branch", "latitude": "1", "longitude": "2", "radius_meters": 5},
    ),
    ("post", "/api/rekognition/createCollection", None),
    ("delete", "/api/rekognition/deleteCollection", None),
]


def call(client, method, path, payload, headers=None):
    kwargs = {"headers": headers or {}}
    if payload is not None:
        kwargs["json"] = payload
    return getattr(client, method)(path, **kwargs)


@pytest.mark.parametrize(("method", "path", "payload"), ADMIN_ONLY)
def test_admin_only_route_without_token_is_unauthorized(client, faces, method, path, payload):
    response = call(client, method, path, payload)

    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}
    assert faces.collection is False


@pytest.mark.parametrize(("method", "path", "payload"), ADMIN_ONLY)
def test_admin_only_route_with_employee_token_is_forbidden(client, faces, method, path, payload):
    headers = {"Authorization": f"Bearer {token_for('employee')}"}

    response = call(client, method, path, payload, headers)

    assert response.status_code == 403
    assert response.json() == {"detail": "You don't have permission to perform this action"}
    assert faces.collection is False


@pytest.mark.parametrize(("method", "path", "payload"), ADMIN_ONLY)
def test_admin_only_route_with_admin_token_succeeds(client, method, path, payload):
    headers = {"Authorization": f"Bearer {token_for('admin')}"}

    assert call(client, method, path, payload, headers).status_code == 200


@pytest.mark.parametrize(
    "path", ["/api/roles/getAllRoles", "/api/areas/getAllAreas", "/api/places/getAllPlaces"]
)
def test_catalog_reads_stay_public_for_the_registration_screen(client, catalog, path):
    assert client.get(path).status_code == 200
