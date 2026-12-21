"""Contract tests for /api/attendance (characterized at baseline e8581f5)."""

from io import BytesIO

from openpyxl import load_workbook

from tests.api.helpers import create_logged_user, image_file

XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


def enter(client, user, place_id, image=None):
    return client.post(
        "/api/attendance/registerEntrance",
        data={"place_id": str(place_id)},
        files=image_file(image if image is not None else user.image),
        headers=user.headers,
    )


def leave(client, user, image=None):
    return client.post(
        "/api/attendance/registerExit",
        files=image_file(image if image is not None else user.image),
        headers=user.headers,
    )


def test_register_entrance_creates_open_attendance(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = enter(client, alice, catalog.place_id)

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {
        "id",
        "user",
        "place",
        "work_date",
        "entry_time",
        "exit_time",
        "total_hours",
        "face_verified",
    }
    assert body["user"]["user_id"] == alice.user_id
    assert body["user"]["role"]["name"] == "employee"
    assert body["place"]["id"] == catalog.place_id
    assert body["exit_time"] is None
    assert body["total_hours"] == 0.0
    assert body["face_verified"] == alice.face_id


def test_register_entrance_twice_the_same_day_is_rejected(client, catalog):
    alice = create_logged_user(client, catalog, "alice")
    first = enter(client, alice, catalog.place_id).json()

    response = enter(client, alice, catalog.place_id)

    assert response.status_code == 400
    assert response.json() == {
        "detail": f"you cant check the entrance, because you checked at {first['entry_time']}"
    }


def test_register_entrance_with_unknown_face_is_rejected(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = enter(client, alice, catalog.place_id, image=b"stranger")

    assert response.status_code == 400
    assert response.json() == {"detail": "your face doesnt coincide with the facial rekognition"}


def test_register_entrance_with_someone_elses_face_is_rejected(client, catalog):
    alice = create_logged_user(client, catalog, "alice")
    bob = create_logged_user(client, catalog, "bob")

    response = enter(client, alice, catalog.place_id, image=bob.image)

    assert response.status_code == 400
    assert response.json() == {"detail": "your face doesnt coincide with the user save in the bd"}


def test_register_entrance_requires_place_and_image(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = client.post("/api/attendance/registerEntrance", headers=alice.headers)

    assert response.status_code == 422


def test_attendance_routes_require_a_token(client):
    assert client.get("/api/attendance/getMyAttendance").status_code == 401


def test_register_exit_closes_attendance(client, catalog):
    alice = create_logged_user(client, catalog, "alice")
    entrance = enter(client, alice, catalog.place_id).json()

    response = leave(client, alice)

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == entrance["id"]
    assert body["exit_time"] is not None
    assert body["exit_time"] >= body["entry_time"]
    assert isinstance(body["total_hours"], float)
    assert body["total_hours"] >= 0


def test_register_exit_without_entrance_is_rejected(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = leave(client, alice)

    assert response.status_code == 400
    assert response.json() == {"detail": "You already checked out"}


def test_register_exit_twice_is_rejected(client, catalog):
    alice = create_logged_user(client, catalog, "alice")
    enter(client, alice, catalog.place_id)
    leave(client, alice)

    response = leave(client, alice)

    assert response.status_code == 400
    assert response.json() == {"detail": "You already checked out"}


def test_register_exit_with_unknown_face_is_rejected(client, catalog):
    alice = create_logged_user(client, catalog, "alice")
    enter(client, alice, catalog.place_id)

    response = leave(client, alice, image=b"stranger")

    assert response.status_code == 400
    assert response.json() == {"detail": "we dont rekognition your face id"}


def test_register_exit_with_someone_elses_face_is_rejected(client, catalog):
    alice = create_logged_user(client, catalog, "alice")
    bob = create_logged_user(client, catalog, "bob")
    enter(client, alice, catalog.place_id)

    response = leave(client, alice, image=bob.image)

    assert response.status_code == 400
    assert response.json() == {"detail": "your face doesnt coincide with the user save in the bd"}


def test_get_my_attendance_lists_own_records(client, catalog):
    alice = create_logged_user(client, catalog, "alice")
    enter(client, alice, catalog.place_id)

    response = client.get("/api/attendance/getMyAttendance", headers=alice.headers)

    assert response.status_code == 200
    assert [a["user"]["name"] for a in response.json()] == ["alice"]


def test_get_my_attendance_when_empty_fails(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = client.get("/api/attendance/getMyAttendance", headers=alice.headers)

    assert response.status_code == 500
    assert response.json() == {"detail": "Internal Server Error (): 404: you dont have attendance"}


def test_get_actual_attendance_returns_today_record(client, catalog):
    alice = create_logged_user(client, catalog, "alice")
    entrance = enter(client, alice, catalog.place_id).json()

    response = client.get("/api/attendance/getActualAttendance", headers=alice.headers)

    assert response.status_code == 200
    assert response.json()["id"] == entrance["id"]


def test_get_actual_attendance_without_entrance_fails(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = client.get("/api/attendance/getActualAttendance", headers=alice.headers)

    assert response.status_code == 400
    assert response.json() == {"detail": "there was an error 404: you dont have check the entrance"}


def test_admin_gets_attendance_by_user_id(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)
    alice = create_logged_user(client, catalog, "alice")
    enter(client, alice, catalog.place_id)

    response = client.get(
        f"/api/attendance/getAttendanceByUserId/{alice.user_id}", headers=admin.headers
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_admin_gets_attendance_of_user_without_records_fails(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)

    response = client.get(
        f"/api/attendance/getAttendanceByUserId/{admin.user_id}", headers=admin.headers
    )

    assert response.status_code == 500
    assert response.json() == {
        "detail": "Internal Server Error (): 404: the users doesnt have attendance"
    }


def test_non_admin_cannot_get_attendance_by_user_id(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = client.get(
        f"/api/attendance/getAttendanceByUserId/{alice.user_id}", headers=alice.headers
    )

    assert response.status_code == 403


def test_admin_gets_all_attendance(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)
    alice = create_logged_user(client, catalog, "alice")
    enter(client, alice, catalog.place_id)
    enter(client, admin, catalog.place_id)

    response = client.get("/api/attendance/getAllAttendance", headers=admin.headers)

    assert response.status_code == 200
    assert sorted(a["user"]["name"] for a in response.json()) == ["alice", "root"]


def test_admin_gets_all_attendance_when_empty_fails(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)

    response = client.get("/api/attendance/getAllAttendance", headers=admin.headers)

    assert response.status_code == 500
    assert response.json() == {"detail": "Internal Server Error (): 404: there`s no attendances"}


def test_admin_downloads_excel_report(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)
    alice = create_logged_user(client, catalog, "alice")
    enter(client, alice, catalog.place_id)

    response = client.post(
        "/api/attendance/createReportAttendance",
        json={"user_id": alice.user_id, "area_id": catalog.area_id},
        headers=admin.headers,
    )

    assert response.status_code == 200
    assert response.headers["content-type"] == XLSX
    assert (
        response.headers["content-disposition"] == "attachment; filename=attendance_report.xlsx"
    )
    sheet = load_workbook(BytesIO(response.content)).active
    assert sheet.title == "Asistencias"
    assert sheet["A1"].value == "Reporte de Asistencias"
    assert [c.value for c in sheet[2]] == [
        "Usuario",
        "Área",
        "Sede",
        "Fecha",
        "Hora Entrada",
        "Hora Salida",
        "Horas Trabajadas",
    ]
    assert [c.value for c in sheet[3]][:3] == ["alice", "Engineering", "HQ"]
    assert sheet["F3"].value == "—"
    assert sheet["A4"].value == "TOTAL HORAS"
    assert sheet["G4"].value == "=SUM(G3:G3)"


def test_report_without_matching_rows_fails(client, catalog):
    admin = create_logged_user(client, catalog, "root", admin=True)

    response = client.post(
        "/api/attendance/createReportAttendance",
        json={"start_date": "2000-01-01", "end_date": "2000-01-31"},
        headers=admin.headers,
    )

    assert response.status_code == 400
    assert response.json() == {
        "detail": "there was an error 404: No existen asistencias con los filtros enviados"
    }


def test_non_admin_cannot_download_report(client, catalog):
    alice = create_logged_user(client, catalog, "alice")

    response = client.post(
        "/api/attendance/createReportAttendance", json={}, headers=alice.headers
    )

    assert response.status_code == 403
