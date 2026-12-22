"""Admin-only routes: 401 without a token, 403 for other roles, no side effects."""

import pytest

from tests.api.helpers import token_for

# (method, path, JSON body, status for an admin whose token user is not in the DB)
ADMIN_ONLY = [
    ("post", "/api/roles", {"name": "supervisor"}, 201),
    ("post", "/api/areas", {"name": "Sales"}, 201),
    (
        "post",
        "/api/places",
        {"name": "Branch", "latitude": "1", "longitude": "2", "radius_meters": 5},
        201,
    ),
    ("get", "/api/users", None, 200),
    ("get", "/api/users/some-user", None, 404),
    ("patch", "/api/users/some-user/role", {"role_id": 1}, 404),
    ("get", "/api/attendance", None, 200),
    ("get", "/api/attendance/report", None, 404),
    ("put", "/api/settings", {"time_format": "12h"}, 200),
]
CASES = [case[:3] for case in ADMIN_ONLY]


def call(client, method, path, payload, headers=None):
    kwargs = {"headers": headers or {}}
    if payload is not None:
        kwargs["json"] = payload
    return getattr(client, method)(path, **kwargs)


@pytest.mark.parametrize(("method", "path", "payload"), CASES)
def test_admin_only_route_without_token_is_unauthorized(client, method, path, payload):
    response = call(client, method, path, payload)

    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}
    assert client.get("/api/roles").json() == []


@pytest.mark.parametrize(("method", "path", "payload"), CASES)
def test_admin_only_route_with_employee_token_is_forbidden(client, method, path, payload):
    headers = {"Authorization": f"Bearer {token_for('employee')}"}

    response = call(client, method, path, payload, headers)

    assert response.status_code == 403
    assert response.json() == {"detail": "You don't have permission to perform this action"}
    assert client.get("/api/roles").json() == []


@pytest.mark.parametrize(("method", "path", "payload", "expected"), ADMIN_ONLY)
def test_admin_only_route_with_admin_token_passes_the_guard(
    client, method, path, payload, expected
):
    headers = {"Authorization": f"Bearer {token_for('admin')}"}

    assert call(client, method, path, payload, headers).status_code == expected


@pytest.mark.parametrize("path", ["/api/roles", "/api/areas", "/api/places"])
def test_catalog_reads_stay_public_for_the_registration_screen(client, catalog, path):
    assert client.get(path).status_code == 200
