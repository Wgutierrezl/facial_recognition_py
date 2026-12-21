"""Known bugs not fixed yet (see docs/ARQUITECTURA.md).

Each test states the desired behavior and is expected to fail until fixed.
"""

import pytest

from tests.api.helpers import image_file, register_user


@pytest.mark.xfail(
    strict=True, reason="Face is indexed before the user row is saved; a DB failure orphans it"
)
def test_failed_registration_should_not_leave_an_orphan_face(client, catalog):
    register_user(client, catalog, "alice")
    failed = client.post(
        "/api/auth/register",
        data={
            "name": "alice",  # users.name is UNIQUE, so the insert fails
            "email": "other@example.com",
            "password": "pw",
            "role_id": str(catalog.employee_role_id),
            "area_id": str(catalog.area_id),
            "place_id": str(catalog.place_id),
        },
        files=image_file(b"orphan-face", field="file"),
    )
    assert failed.status_code == 500

    retry = register_user(client, catalog, "bob", image=b"orphan-face")

    assert retry.status_code == 200
