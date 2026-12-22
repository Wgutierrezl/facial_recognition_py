"""Contract tests for /api/auth and /api/users."""

import os

import pytest
from jose import jwt

from tests.api.helpers import (
    PASSWORD,
    admin_headers,
    create_logged_user,
    image_file,
    login,
    register_user,
)


def test_register_user_returns_profile_with_nested_catalog(client, catalog):
    response = register_user(client, catalog, "alice")

    assert response.status_code == 201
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


def test_register_user_always_creates_an_employee_even_if_admin_is_requested(
    client, catalog
):
    response = register_user(client, catalog, "mallory", role_id=catalog.admin_role_id)

    assert response.status_code == 201
    assert response.json()["role"] == {"id": catalog.employee_role_id, "name": "employee"}
    token = login(client, "mallory@example.com").json()["token"]
    forbidden = client.get(
        "/api/users", headers={"Authorization": f"Bearer {token}"}
    )
    assert forbidden.status_code == 403


def test_register_user_without_role_id_creates_an_employee(client, catalog):
    response = client.post(
        "/api/auth/register",
        data={
            "name": "alice",
            "email": "alice@example.com",
            "password": PASSWORD,
            "area_id": str(catalog.area_id),
            "place_id": str(catalog.place_id),
        },
        files=image_file(b"alice-face", field="file"),
    )

    assert response.status_code == 201, response.text
    assert response.json()["role"]["name"] == "employee"


def test_register_user_with_taken_email_is_rejected(client, catalog):
    register_user(client, catalog, "alice")

    response = register_user(client, catalog, "alice", image=b"another-face")

    assert response.status_code == 409
    assert response.json() == {"detail": "A user with this email already exists"}


def test_register_user_with_already_indexed_face_is_rejected(client, catalog):
    register_user(client, catalog, "alice", image=b"same-face")

    response = register_user(client, catalog, "bob", image=b"same-face")

    assert response.status_code == 409
    assert response.json() == {"detail": "A user with this face already exists"}


def test_register_user_without_a_detectable_face_fails(client, catalog):
    response = register_user(client, catalog, "alice", image=b"no-face-in-this-picture")

    assert response.status_code == 422
    assert response.json() == {"detail": "No face detected in the image"}


def test_register_user_without_file_is_unprocessable(client, catalog):
    response = client.post(
        "/api/auth/register",
        data={"name": "alice", "email": "a@x.com", "password": "p", "role_id": "1"},
    )

    assert response.status_code == 422


def test_register_user_with_extra_photos_logs_in_with_any_of_them(client, catalog):
    response = register_user(
        client, catalog, "alice", extra_images=(b"alice-left", b"alice-right")
    )
    assert response.status_code == 201, response.text

    login_response = client.post(
        "/api/auth/login/face", files=image_file(b"alice-right")
    )

    assert login_response.status_code == 200
    assert login_response.json()["user_id"] == response.json()["user_id"]


def test_register_user_ignores_empty_extra_photo_parts(client, catalog, faces):
    response = client.post(
        "/api/auth/register",
        data={
            "name": "alice",
            "email": "alice@example.com",
            "password": "pw",
            "role_id": str(catalog.employee_role_id),
            "area_id": str(catalog.area_id),
            "place_id": str(catalog.place_id),
        },
        files=[
            ("file", ("face.jpg", b"alice-face", "image/jpeg")),
            ("extra_files", ("", b"", "application/octet-stream")),
            ("extra_files", ("empty.jpg", b"", "image/jpeg")),
        ],
    )

    assert response.status_code == 201, response.text
    assert faces.indexed_extra_images == []


def test_register_user_with_more_than_two_extra_photos_is_rejected(client, catalog):
    response = register_user(
        client, catalog, "alice", extra_images=(b"a-1", b"a-2", b"a-3")
    )

    assert response.status_code == 400
    assert response.json() == {"detail": "You can upload at most 2 extra photos"}


def test_register_user_with_extra_photo_of_another_person_is_rejected(client, catalog):
    response = register_user(client, catalog, "alice", extra_images=(b"stranger-face",))

    assert response.status_code == 400
    assert response.json() == {
        "detail": "The extra photos must show the same person as the main photo"
    }


def test_login_manually_returns_session_with_signed_token(client, catalog):
    user = register_user(client, catalog, "alice").json()

    response = login(client, "alice@example.com")

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"user_id", "name", "role", "token"}
    assert body["user_id"] == user["user_id"]
    assert body["name"] == "alice"
    assert body["role"] == "employee"
    claims = jwt.decode(body["token"], os.environ["JWT_SECRET_KEY"], algorithms=["HS256"])
    assert claims["user_id"] == user["user_id"]
    assert claims["name"] == "alice"
    assert claims["email"] == "alice@example.com"
    assert claims["role"] == "employee"
    assert "exp" in claims


def test_login_manually_with_wrong_password_fails(client, catalog):
    register_user(client, catalog, "alice")

    response = login(client, "alice@example.com", "wrong")

    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid email or password"}


def test_login_manually_with_unknown_email_fails(client, catalog):
    response = login(client, "ghost@example.com", PASSWORD)

    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid email or password"}


def test_search_user_by_face_returns_session(client, catalog):
    user = register_user(client, catalog, "alice", image=b"alice-face").json()

    response = client.post("/api/auth/login/face", files=image_file(b"alice-face"))

    assert response.status_code == 200
    body = response.json()
    assert body["user_id"] == user["user_id"]
    assert body["name"] == "alice"
    assert body["role"] == "employee"
    profile = client.get(
        "/api/users/me", headers={"Authorization": f"Bearer {body['token']}"}
    )
    assert profile.json()["user_id"] == user["user_id"]


def test_search_user_by_unknown_face_fails(client, catalog):
    response = client.post("/api/auth/login/face", files=image_file(b"stranger"))

    assert response.status_code == 401
    assert response.json() == {"detail": "Face not recognized"}


def test_get_profile_returns_current_user(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = client.get("/api/users/me", headers=alice.headers)

    assert response.status_code == 200
    assert response.json()["email"] == "alice@example.com"


def test_protected_route_without_token_is_rejected(client):
    response = client.get("/api/users/me")

    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}


def test_protected_route_with_invalid_token_is_rejected(client):
    response = client.get("/api/users/me", headers={"Authorization": "Bearer nope"})

    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid authentication credentials"}


def test_token_without_user_id_is_rejected(client):
    token = jwt.encode({"name": "x"}, os.environ["JWT_SECRET_KEY"], algorithm="HS256")

    response = client.get("/api/users/me", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid authentication credentials"}


def test_get_profile_of_unknown_user_fails(client):
    token = jwt.encode({"user_id": "ghost"}, os.environ["JWT_SECRET_KEY"], algorithm="HS256")

    response = client.get("/api/users/me", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 404
    assert response.json() == {"detail": "User not found"}


def test_admin_lists_all_users(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)
    create_logged_user(client, catalog, "alice")

    response = client.get("/api/users", headers=admin.headers)

    assert response.status_code == 200
    assert sorted(u["name"] for u in response.json()) == ["alice", "root"]


def test_non_admin_cannot_list_users(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = client.get("/api/users", headers=alice.headers)

    assert response.status_code == 403
    assert response.json() == {"detail": "You don't have permission to perform this action"}


def test_admin_gets_user_by_id(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)
    alice = create_logged_user(client, catalog, "alice")

    response = client.get(f"/api/users/{alice.user_id}", headers=admin.headers)

    assert response.status_code == 200
    assert response.json()["name"] == "alice"


def test_admin_gets_unknown_user_by_id_fails(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)

    response = client.get("/api/users/ghost", headers=admin.headers)

    assert response.status_code == 404
    assert response.json() == {"detail": "User not found"}


# --- GET /api/users/{user_id}/photo ---------------------------------------


def test_admin_gets_the_registration_photo_of_a_user(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)
    alice = create_logged_user(client, catalog, "alice")

    response = client.get(f"/api/users/{alice.user_id}/photo", headers=admin.headers)

    assert response.status_code == 200
    assert response.content == b"alice-face"
    assert response.headers["content-type"] == "image/jpeg"


def test_user_photo_keeps_the_uploaded_content_type_and_not_the_extra_photos(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)
    registered = client.post(
        "/api/auth/register",
        data={
            "name": "alice",
            "email": "alice@example.com",
            "password": PASSWORD,
            "area_id": str(catalog.area_id),
            "place_id": str(catalog.place_id),
        },
        files=[
            ("file", ("face.png", b"alice-main", "image/png")),
            ("extra_files", ("extra.jpg", b"alice-extra", "image/jpeg")),
        ],
    )
    assert registered.status_code == 201

    response = client.get(f"/api/users/{registered.json()['user_id']}/photo", headers=admin.headers)

    assert response.status_code == 200
    assert response.content == b"alice-main"
    assert response.headers["content-type"] == "image/png"


def test_user_photo_with_a_non_image_upload_type_is_served_as_jpeg(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)
    registered = client.post(
        "/api/auth/register",
        data={
            "name": "alice",
            "email": "alice@example.com",
            "password": PASSWORD,
            "area_id": str(catalog.area_id),
            "place_id": str(catalog.place_id),
        },
        files=[("file", ("face.html", b"alice-main", "text/html"))],
    )
    assert registered.status_code == 201

    response = client.get(f"/api/users/{registered.json()['user_id']}/photo", headers=admin.headers)

    assert response.headers["content-type"] == "image/jpeg"
    assert response.headers["x-content-type-options"] == "nosniff"


def test_employee_cannot_get_a_user_photo(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = client.get(f"/api/users/{alice.user_id}/photo", headers=alice.headers)

    assert response.status_code == 403
    assert response.json() == {"detail": "You don't have permission to perform this action"}


def test_user_photo_requires_a_token(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = client.get(f"/api/users/{alice.user_id}/photo")

    assert response.status_code == 401


def test_photo_of_a_user_without_one_is_not_found(client):
    response = client.get("/api/users/ghost/photo", headers=admin_headers())

    assert response.status_code == 404
    assert response.json() == {"detail": "User photo not found"}


# --- PATCH /api/users/{user_id}/role --------------------------------------


def update_role(client, user_id, role_id, headers=None):
    return client.patch(
        f"/api/users/{user_id}/role", json={"role_id": role_id}, headers=headers or {}
    )


def test_admin_promotes_an_employee_who_gets_admin_rights_on_next_login(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)
    alice = create_logged_user(client, catalog, "alice")

    response = update_role(client, alice.user_id, catalog.admin_role_id, admin.headers)

    assert response.status_code == 200
    assert response.json()["user_id"] == alice.user_id
    assert response.json()["role"] == {"id": catalog.admin_role_id, "name": "admin"}
    token = login(client, alice.email).json()["token"]
    listed = client.get("/api/users", headers={"Authorization": f"Bearer {token}"})
    assert listed.status_code == 200


def test_update_user_role_requires_an_admin_token(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    without_token = update_role(client, alice.user_id, catalog.admin_role_id)
    as_employee = update_role(client, alice.user_id, catalog.admin_role_id, alice.headers)

    assert without_token.status_code == 401
    assert as_employee.status_code == 403
    assert as_employee.json() == {"detail": "You don't have permission to perform this action"}
    assert login(client, alice.email).json()["role"] == "employee"


def test_update_user_role_with_unknown_user_or_role_is_not_found(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)

    unknown_user = update_role(client, "ghost", catalog.admin_role_id, admin.headers)
    unknown_role = update_role(client, admin.user_id, 999, admin.headers)

    assert unknown_user.status_code == 404
    assert unknown_user.json() == {"detail": "User not found"}
    assert unknown_role.status_code == 404
    assert unknown_role.json() == {"detail": "Role not found"}


@pytest.mark.parametrize("target", ["self", "another admin"])
def test_admins_cannot_be_demoted_through_the_api(client, catalog, target):
    admin = create_logged_user(client, catalog, "root", admin=True)
    other = create_logged_user(client, catalog, "ops", admin=True)
    victim = admin if target == "self" else other

    response = update_role(client, victim.user_id, catalog.employee_role_id, admin.headers)

    assert response.status_code == 400
    assert response.json() == {
        "detail": "An admin's role can only be changed with the server command line"
    }
    assert login(client, victim.email).json()["role"] == "admin"


def test_update_user_role_without_role_id_is_unprocessable(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)

    response = client.patch(f"/api/users/{admin.user_id}/role", json={}, headers=admin.headers)

    assert response.status_code == 422


def test_empty_user_list_is_an_empty_list(client):
    response = client.get("/api/users", headers=admin_headers())

    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("post", "/api/users/registerUser"),
        ("post", "/api/users/loginManually"),
        ("post", "/api/users/searchUserByFace"),
        ("get", "/api/users/getAllUsers"),
        ("get", "/api/users/getProfile"),
        ("put", "/api/users/updateUserRole/x"),
    ],
)
def test_old_user_routes_no_longer_exist(client, method, path):
    assert getattr(client, method)(path).status_code in (401, 404, 405)


@pytest.mark.parametrize("declared", ["image/svg+xml", "image/", "image/x-anything"])
def test_user_photo_with_a_non_photo_image_type_is_served_as_jpeg(client, catalog, declared):
    admin = create_logged_user(client, catalog, "root", admin=True)
    registered = client.post(
        "/api/auth/register",
        data={
            "name": "alice",
            "email": "alice@example.com",
            "password": PASSWORD,
            "area_id": str(catalog.area_id),
            "place_id": str(catalog.place_id),
        },
        files=[("file", ("face", b"alice-main", declared))],
    )
    assert registered.status_code == 201

    response = client.get(f"/api/users/{registered.json()['user_id']}/photo", headers=admin.headers)

    assert response.status_code == 200
    assert response.headers["content-type"] == "image/jpeg"
