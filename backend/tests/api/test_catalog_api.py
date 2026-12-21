"""Contract tests for /api/roles, /api/areas and /api/places.

The legacy controllers wrap every error (including their own 404s) in a
generic 500 "Internal Server Error". That behavior is part of the contract
characterized at baseline e8581f5 and is preserved on purpose.
"""

import pytest

from tests.api.helpers import admin_headers

INTERNAL = {"detail": "Internal Server Error"}


def test_create_and_get_role(client):
    created = client.post("/api/roles/createRole", json={"name": "admin"}, headers=admin_headers())

    assert created.status_code == 200
    assert created.json() == {"id": 1, "name": "admin"}
    assert client.get("/api/roles/getRoleById/1").json() == {"id": 1, "name": "admin"}
    assert client.get("/api/roles/getAllRoles").json() == [{"id": 1, "name": "admin"}]


def test_create_and_get_area(client):
    created = client.post(
        "/api/areas/createArea", json={"name": "Engineering"}, headers=admin_headers()
    )

    assert created.status_code == 200
    assert created.json() == {"id": 1, "name": "Engineering"}
    assert client.get("/api/areas/getAreaById/1").json() == {"id": 1, "name": "Engineering"}
    assert client.get("/api/areas/getAllAreas").json() == [{"id": 1, "name": "Engineering"}]


def test_create_and_get_place(client):
    payload = {"name": "HQ", "latitude": "6.25", "longitude": "-75.56", "radius_meters": 80}

    created = client.post("/api/places/createPlace", json=payload, headers=admin_headers())

    assert created.status_code == 200
    assert created.json() == {"id": 1, **payload}
    assert client.get("/api/places/getPlaceById/1").json() == {"id": 1, **payload}
    assert client.get("/api/places/getAllPlaces").json() == [{"id": 1, **payload}]


@pytest.mark.parametrize(
    "path",
    ["/api/roles/getRoleById/99", "/api/areas/getAreaById/99", "/api/places/getPlaceById/99"],
)
def test_get_missing_item_surfaces_as_internal_error(client, path):
    response = client.get(path)

    assert response.status_code == 500
    assert response.json() == INTERNAL


def test_get_all_areas_when_empty_returns_empty_list(client):
    response = client.get("/api/areas/getAllAreas")

    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.parametrize("path", ["/api/roles/getAllRoles", "/api/places/getAllPlaces"])
def test_get_all_roles_or_places_when_empty_surfaces_as_internal_error(client, path):
    response = client.get(path)

    assert response.status_code == 500
    assert response.json() == INTERNAL


@pytest.mark.parametrize(
    ("path", "payload"),
    [
        ("/api/roles/createRole", {"name": "admin"}),
        ("/api/areas/createArea", {"name": "Engineering"}),
        (
            "/api/places/createPlace",
            {"name": "HQ", "latitude": "1", "longitude": "2", "radius_meters": 5},
        ),
    ],
)
def test_duplicate_name_surfaces_as_internal_error(client, path, payload):
    assert client.post(path, json=payload, headers=admin_headers()).status_code == 200

    response = client.post(path, json=payload, headers=admin_headers())

    assert response.status_code == 500
    assert response.json() == INTERNAL


@pytest.mark.parametrize(
    "path", ["/api/roles/createRole", "/api/areas/createArea", "/api/places/createPlace"]
)
def test_create_without_required_fields_is_unprocessable(client, path):
    assert client.post(path, json={}, headers=admin_headers()).status_code == 422
