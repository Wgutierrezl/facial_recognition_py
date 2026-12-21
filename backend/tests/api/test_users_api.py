"""Contract tests for /api/users (characterized at baseline e8581f5)."""

import os

from jose import jwt

from tests.api.helpers import (
    PASSWORD,
    create_logged_user,
    image_file,
    login,
    register_user,
)


def test_register_user_returns_profile_with_nested_catalog(client, catalog):
    response = register_user(client, catalog, "alice")

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"user_id", "name", "email", "role", "area", "place", "face_id"}
    assert body["name"] == "alice"
    assert body["email"] == "alice@example.com"
    assert body["role"] == {"id": catalog.employee_role_id, "name": "employee"}
    assert body["area"] == {"id": catalog.area_id, "name": "Engineering"}
    assert body["place"] == {
        "id": catalog.place_id,
        "name": "HQ",
        "latitude": "6.25",
        "longitude": "-75.56",
        "radius_meters": 80,
    }
    assert body["face_id"]
    assert body["user_id"]


def test_register_user_with_taken_email_is_rejected(client, catalog):
    register_user(client, catalog, "alice")

    response = register_user(client, catalog, "alice", image=b"another-face")

    assert response.status_code == 400
    assert response.json() == {"detail": "User with this email already exists"}


def test_register_user_with_already_indexed_face_is_rejected(client, catalog):
    register_user(client, catalog, "alice", image=b"same-face")

    response = register_user(client, catalog, "bob", image=b"same-face")

    assert response.status_code == 400
    assert response.json() == {"detail": "User with this face already exists"}


def test_register_user_without_a_detectable_face_fails(client, catalog):
    response = register_user(client, catalog, "alice", image=b"no-face-in-this-picture")

    assert response.status_code == 500
    assert response.json() == {
        "detail": "Internal Server Error (): No se detectó ningún rostro en la imagen"
    }


def test_register_user_without_file_is_unprocessable(client, catalog):
    response = client.post(
        "/api/users/registerUser",
        data={"name": "alice", "email": "a@x.com", "password": "p", "role_id": "1"},
    )

    assert response.status_code == 422


def test_login_manually_returns_session_with_signed_token(client, catalog):
    user = register_user(client, catalog, "alice").json()

    response = login(client, "alice@example.com")

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"user_id", "name", "rol", "token"}
    assert body["user_id"] == user["user_id"]
    assert body["name"] == "alice"
    assert body["rol"] == "employee"
    claims = jwt.decode(body["token"], os.environ["JWT_SECRET_KEY"], algorithms=["HS256"])
    assert claims["user_id"] == user["user_id"]
    assert claims["name"] == "alice"
    assert claims["email"] == "alice@example.com"
    assert claims["role"] == "employee"
    assert "exp" in claims


def test_login_manually_with_wrong_password_fails(client, catalog):
    register_user(client, catalog, "alice")

    response = login(client, "alice@example.com", "wrong")

    assert response.status_code == 500
    assert response.json() == {"detail": "Internal Server Error (): 401: Invalid credentials ()"}


def test_login_manually_with_unknown_email_fails(client, catalog):
    response = login(client, "ghost@example.com", PASSWORD)

    assert response.status_code == 500
    assert response.json() == {"detail": "Internal Server Error (): 401: Invalid credentials ()"}


def test_search_user_by_face_returns_session(client, catalog):
    user = register_user(client, catalog, "alice", image=b"alice-face").json()

    response = client.post("/api/users/searchUserByFace", files=image_file(b"alice-face"))

    assert response.status_code == 200
    body = response.json()
    assert body["user_id"] == user["user_id"]
    assert body["name"] == "alice"
    assert body["rol"] == "employee"
    profile = client.get(
        "/api/users/getProfile", headers={"Authorization": f"Bearer {body['token']}"}
    )
    assert profile.json()["user_id"] == user["user_id"]


def test_search_user_by_unknown_face_fails(client, catalog):
    response = client.post("/api/users/searchUserByFace", files=image_file(b"stranger"))

    assert response.status_code == 500
    assert response.json() == {"detail": "Internal Server Error (): 404: User not found"}


def test_get_profile_returns_current_user(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = client.get("/api/users/getProfile", headers=alice.headers)

    assert response.status_code == 200
    assert response.json()["email"] == "alice@example.com"


def test_protected_route_without_token_is_rejected(client):
    response = client.get("/api/users/getProfile")

    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}


def test_protected_route_with_invalid_token_is_rejected(client):
    response = client.get("/api/users/getProfile", headers={"Authorization": "Bearer nope"})

    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid authentication credentials"}


def test_token_without_user_id_is_rejected(client):
    token = jwt.encode({"name": "x"}, os.environ["JWT_SECRET_KEY"], algorithm="HS256")

    response = client.get("/api/users/getProfile", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid authentication credentials"}


def test_get_profile_of_unknown_user_fails(client):
    token = jwt.encode({"user_id": "ghost"}, os.environ["JWT_SECRET_KEY"], algorithm="HS256")

    response = client.get("/api/users/getProfile", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 500
    assert response.json() == {"detail": "Internal Server Error (): 401: Invalid credentials ()"}


def test_admin_lists_all_users(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)
    create_logged_user(client, catalog, "alice")

    response = client.get("/api/users/getAllUsers", headers=admin.headers)

    assert response.status_code == 200
    assert sorted(u["name"] for u in response.json()) == ["alice", "root"]


def test_non_admin_cannot_list_users(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = client.get("/api/users/getAllUsers", headers=alice.headers)

    assert response.status_code == 403
    assert response.json() == {"detail": "You don't have permission to perform this action"}


def test_admin_gets_user_by_id(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)
    alice = create_logged_user(client, catalog, "alice")

    response = client.get(f"/api/users/getUserById/{alice.user_id}", headers=admin.headers)

    assert response.status_code == 200
    assert response.json()["name"] == "alice"


def test_admin_gets_unknown_user_by_id_fails(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)

    response = client.get("/api/users/getUserById/ghost", headers=admin.headers)

    assert response.status_code == 500
    assert response.json() == {"detail": "Internal Server Error (): 401: Invalid credentials ()"}
