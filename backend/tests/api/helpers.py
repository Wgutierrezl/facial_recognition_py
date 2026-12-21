"""Pure-HTTP helpers shared by the API (contract) tests.

They talk to the application through the public HTTP interface so the same
tests can characterize any implementation of the contract. The one exception
is creating admins, which only the bootstrap command can do.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from jose import jwt

from app.application.dto import BootstrapAdminCommand

PASSWORD = "s3cret-pass"


@dataclass
class Catalog:
    admin_role_id: int
    employee_role_id: int
    area_id: int
    place_id: int


@dataclass
class RegisteredUser:
    user_id: str
    name: str
    email: str
    face_id: str
    image: bytes
    token: str

    @property
    def headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self.token}"}


def token_for(role: str) -> str:
    """A token signed with the test secret for a user that only exists in the claims."""
    claims = {
        "user_id": f"{role}-in-token",
        "name": role,
        "email": f"{role}@example.com",
        "role": role,
        "exp": datetime.now(UTC) + timedelta(minutes=5),
    }
    return jwt.encode(claims, os.environ["JWT_SECRET_KEY"], algorithm="HS256")


def admin_headers() -> dict[str, str]:
    return {"Authorization": f"Bearer {token_for('admin')}"}


def seed_catalog(client: TestClient) -> Catalog:
    headers = admin_headers()
    admin = client.post("/api/roles/createRole", json={"name": "admin"}, headers=headers).json()
    employee = client.post(
        "/api/roles/createRole", json={"name": "employee"}, headers=headers
    ).json()
    area = client.post(
        "/api/areas/createArea", json={"name": "Engineering"}, headers=headers
    ).json()
    place = client.post(
        "/api/places/createPlace",
        json={"name": "HQ", "latitude": "6.25", "longitude": "-75.56", "radius_meters": 80},
        headers=headers,
    ).json()
    return Catalog(admin["id"], employee["id"], area["id"], place["id"])


def register_user(
    client: TestClient,
    catalog: Catalog,
    name: str,
    *,
    image: bytes | None = None,
    extra_images: tuple[bytes, ...] = (),
    role_id: int | None = None,
):
    """Register through the public route, sending role_id as the mobile app does."""
    image = image if image is not None else f"{name}-face".encode()
    role_id = catalog.employee_role_id if role_id is None else role_id
    return client.post(
        "/api/users/registerUser",
        data={
            "name": name,
            "email": f"{name}@example.com",
            "password": PASSWORD,
            "role_id": str(role_id),
            "area_id": str(catalog.area_id),
            "place_id": str(catalog.place_id),
        },
        files=[
            ("file", ("face.jpg", image, "image/jpeg")),
            *(("extra_files", (f"extra-{i}.jpg", extra, "image/jpeg"))
              for i, extra in enumerate(extra_images)),
        ],
    )


def login(client: TestClient, email: str, password: str = PASSWORD):
    return client.post("/api/users/loginManually", json={"email": email, "password": password})


def create_logged_user(
    client: TestClient, catalog: Catalog, name: str, *, admin: bool = False
) -> RegisteredUser:
    """Register a user and log in. Admins come from the bootstrap command's use case,
    the only way to create one, since public registration always grants "employee"."""
    image = f"{name}-face".encode()
    if admin:
        user = _bootstrap_admin(client, name, image)
        user_id, email, face_id = user.user_id, user.email, user.face_id
    else:
        response = register_user(client, catalog, name, image=image)
        assert response.status_code == 200, response.text
        body = response.json()
        user_id, email, face_id = body["user_id"], body["email"], body["face_id"]
    token = login(client, email).json()["token"]
    return RegisteredUser(user_id, name, email, face_id, image, token)


def _bootstrap_admin(client: TestClient, name: str, image: bytes):
    container = client.app.state.container
    command = BootstrapAdminCommand(
        name=name,
        email=f"{name}@example.com",
        password=PASSWORD,
        image=image,
        area_name="Engineering",
        place_name="HQ",
        latitude="6.25",
        longitude="-75.56",
        radius_meters=80,
    )
    with container.session_factory() as session:
        return container.bootstrap_admin(session).execute(command)


def image_file(content: bytes, field: str = "image") -> dict:
    return {field: ("face.jpg", content, "image/jpeg")}
