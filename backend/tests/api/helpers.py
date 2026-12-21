"""Pure-HTTP helpers shared by the API (contract) tests.

They only talk to the application through the public HTTP interface so the
same tests can characterize any implementation of the contract.
"""

from __future__ import annotations

from dataclasses import dataclass

from fastapi.testclient import TestClient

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


def seed_catalog(client: TestClient) -> Catalog:
    admin = client.post("/api/roles/createRole", json={"name": "admin"}).json()
    employee = client.post("/api/roles/createRole", json={"name": "employee"}).json()
    area = client.post("/api/areas/createArea", json={"name": "Engineering"}).json()
    place = client.post(
        "/api/places/createPlace",
        json={"name": "HQ", "latitude": "6.25", "longitude": "-75.56", "radius_meters": 80},
    ).json()
    return Catalog(admin["id"], employee["id"], area["id"], place["id"])


def register_user(
    client: TestClient,
    catalog: Catalog,
    name: str,
    *,
    admin: bool = False,
    image: bytes | None = None,
    extra_images: tuple[bytes, ...] = (),
):
    image = image if image is not None else f"{name}-face".encode()
    role_id = catalog.admin_role_id if admin else catalog.employee_role_id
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
    image = f"{name}-face".encode()
    response = register_user(client, catalog, name, admin=admin, image=image)
    assert response.status_code == 200, response.text
    body = response.json()
    token = login(client, body["email"]).json()["token"]
    return RegisteredUser(body["user_id"], name, body["email"], body["face_id"], image, token)


def image_file(content: bytes, field: str = "image") -> dict:
    return {field: ("face.jpg", content, "image/jpeg")}
