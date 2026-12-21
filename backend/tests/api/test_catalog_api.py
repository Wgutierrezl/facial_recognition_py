"""Contract tests for /api/roles, /api/areas and /api/places."""

import pytest

from tests.api.helpers import admin_headers

PLACE = {"name": "HQ", "latitude": "6.25", "longitude": "-75.56", "radius_meters": 80}
CREATE_CASES = [
    ("/api/roles", {"name": "admin"}),
    ("/api/areas", {"name": "Engineering"}),
    ("/api/places", PLACE),
]


@pytest.mark.parametrize(("path", "payload"), CREATE_CASES)
def test_admin_creates_an_item_and_it_is_listed(client, path, payload):
    created = client.post(path, json=payload, headers=admin_headers())

    assert created.status_code == 201
    assert created.json() == {"id": 1, **payload}
    assert client.get(path).json() == [{"id": 1, **payload}]


@pytest.mark.parametrize("path", ["/api/roles", "/api/areas", "/api/places"])
def test_empty_catalog_lists_return_an_empty_list(client, path):
    response = client.get(path)

    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.parametrize(("path", "payload"), CREATE_CASES)
def test_duplicate_name_is_a_conflict(client, path, payload):
    assert client.post(path, json=payload, headers=admin_headers()).status_code == 201

    response = client.post(path, json=payload, headers=admin_headers())

    assert response.status_code == 409
    assert response.json() == {"detail": f"An item named '{payload['name']}' already exists"}
    assert len(client.get(path).json()) == 1


@pytest.mark.parametrize("path", ["/api/roles", "/api/areas", "/api/places"])
def test_create_without_required_fields_is_unprocessable(client, path):
    assert client.post(path, json={}, headers=admin_headers()).status_code == 422


@pytest.mark.parametrize(
    "path",
    [
        "/api/roles/1", "/api/areas/1", "/api/places/1",
        "/api/roles/createRole", "/api/roles/getAllRoles", "/api/roles/getRoleById/1",
        "/api/areas/getAllAreas", "/api/places/getAllPlaces",
    ],
)
def test_removed_catalog_routes_no_longer_exist(client, path):
    assert client.get(path).status_code in (404, 405)
