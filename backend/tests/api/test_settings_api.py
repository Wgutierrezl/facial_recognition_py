"""Organization settings: any signed-in user reads them, only admins change them."""

from tests.api.helpers import admin_headers, token_for


def employee_headers() -> dict[str, str]:
    return {"Authorization": f"Bearer {token_for('employee')}"}


def test_get_settings_without_token_is_unauthorized(client):
    response = client.get("/api/settings")

    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}


def test_get_settings_as_employee_returns_the_24_hour_default(client):
    response = client.get("/api/settings", headers=employee_headers())

    assert response.status_code == 200
    assert response.json() == {"time_format": "24h"}


def test_put_settings_as_employee_is_forbidden_and_changes_nothing(client):
    response = client.put("/api/settings", json={"time_format": "12h"}, headers=employee_headers())

    assert response.status_code == 403
    assert response.json() == {"detail": "You don't have permission to perform this action"}
    assert client.get("/api/settings", headers=employee_headers()).json() == {"time_format": "24h"}


def test_put_settings_as_admin_saves_the_format_for_every_user(client):
    response = client.put("/api/settings", json={"time_format": "12h"}, headers=admin_headers())

    assert response.status_code == 200
    assert response.json() == {"time_format": "12h"}
    assert client.get("/api/settings", headers=employee_headers()).json() == {"time_format": "12h"}

    back = client.put("/api/settings", json={"time_format": "24h"}, headers=admin_headers())

    assert back.json() == {"time_format": "24h"}
    assert client.get("/api/settings", headers=admin_headers()).json() == {"time_format": "24h"}


def test_put_settings_with_an_invalid_format_is_rejected_and_changes_nothing(client):
    for body in ({"time_format": "13h"}, {}):
        response = client.put("/api/settings", json=body, headers=admin_headers())

        assert response.status_code == 422

    assert client.get("/api/settings", headers=admin_headers()).json() == {"time_format": "24h"}
