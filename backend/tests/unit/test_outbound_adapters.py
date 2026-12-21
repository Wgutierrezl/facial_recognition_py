"""Outbound adapters that need no database: AWS (stubbed client), JWT, Argon2, Excel."""

from datetime import UTC, date, datetime, time

import pytest
from botocore.exceptions import ClientError
from jose import jwt
from openpyxl import load_workbook

from app.adapters.outbound.aws.rekognition import RekognitionFaceRecognizer
from app.adapters.outbound.excel.attendance_report import ExcelReportExporter
from app.adapters.outbound.security.argon2_hasher import Argon2PasswordHasher
from app.adapters.outbound.security.jwt_tokens import JwtTokenService
from app.adapters.outbound.system.clock import SystemClock
from app.application.dto import ReportRow
from app.domain.entities import Role, User
from app.domain.errors import (
    InvalidTokenError,
    MultiPhotoEnrollmentNotSupportedError,
    NoFaceDetectedError,
)
from tests.fakes import FixedClock


def _client_error(operation):
    return ClientError({"Error": {"Code": "Boom", "Message": "boom"}}, operation)


class StubRekognitionClient:
    class exceptions:  # noqa: N801 - mirrors boto3's client.exceptions namespace
        class ResourceAlreadyExistsException(Exception):
            pass

        class ResourceNotFoundException(Exception):
            pass

    def __init__(self, **responses):
        self.responses = responses
        self.calls = []

    def _respond(self, name, **kwargs):
        self.calls.append((name, kwargs))
        response = self.responses.get(name)
        if isinstance(response, Exception):
            raise response
        return response

    def create_collection(self, **kwargs):
        return self._respond("create_collection", **kwargs)

    def delete_collection(self, **kwargs):
        return self._respond("delete_collection", **kwargs)

    def index_faces(self, **kwargs):
        return self._respond("index_faces", **kwargs)

    def search_faces_by_image(self, **kwargs):
        return self._respond("search_faces_by_image", **kwargs)


def recognizer(client):
    created = []

    def factory(service, region_name=None):
        created.append((service, region_name))
        return client

    adapter = RekognitionFaceRecognizer("users_collection", "sa-east-1", client_factory=factory)
    return adapter, created


def test_rekognition_client_is_created_lazily_once_with_region():
    client = StubRekognitionClient(search_faces_by_image={"FaceMatches": []})
    adapter, created = recognizer(client)

    assert created == []
    adapter.search_face(b"img")
    adapter.search_face(b"img")
    assert created == [("rekognition", "sa-east-1")]


def test_rekognition_search_face_returns_best_match_with_legacy_parameters():
    client = StubRekognitionClient(
        search_faces_by_image={"FaceMatches": [{"Face": {"FaceId": "abc"}}]}
    )
    adapter, _ = recognizer(client)

    assert adapter.search_face(b"img") == "abc"
    assert client.calls == [
        (
            "search_faces_by_image",
            {
                "CollectionId": "users_collection",
                "Image": {"Bytes": b"img"},
                "FaceMatchThreshold": 80,
                "MaxFaces": 1,
            },
        )
    ]


def test_rekognition_search_face_without_match_returns_none():
    adapter, _ = recognizer(StubRekognitionClient(search_faces_by_image={"FaceMatches": []}))

    assert adapter.search_face(b"img") is None


def test_rekognition_index_face_returns_face_id():
    client = StubRekognitionClient(index_faces={"FaceRecords": [{"Face": {"FaceId": "f1"}}]})
    adapter, _ = recognizer(client)

    assert adapter.index_face(b"img", "ext") == "f1"
    assert client.calls[0][1] == {
        "CollectionId": "users_collection",
        "Image": {"Bytes": b"img"},
        "ExternalImageId": "ext",
        "DetectionAttributes": [],
    }


def test_rekognition_rejects_extra_enrollment_images_without_calling_aws():
    client = StubRekognitionClient(index_faces={"FaceRecords": [{"Face": {"FaceId": "f1"}}]})
    adapter, _ = recognizer(client)

    with pytest.raises(MultiPhotoEnrollmentNotSupportedError) as error:
        adapter.index_face(b"img", "ext", extra_images=[b"extra"])

    assert str(error.value) == "Extra photos are not supported by the configured face provider"
    assert client.calls == []
    assert adapter.supports_extra_images is False


def test_rekognition_index_face_without_face_raises():
    adapter, _ = recognizer(StubRekognitionClient(index_faces={"FaceRecords": []}))

    with pytest.raises(NoFaceDetectedError):
        adapter.index_face(b"img", "ext")


def test_rekognition_create_collection_is_idempotent():
    client = StubRekognitionClient(
        create_collection=StubRekognitionClient.exceptions.ResourceAlreadyExistsException()
    )
    adapter, _ = recognizer(client)

    adapter.ensure_ready()

    assert client.calls == [("create_collection", {"CollectionId": "users_collection"})]


def test_rekognition_delete_collection_reports_missing_collection():
    client = StubRekognitionClient(
        delete_collection=StubRekognitionClient.exceptions.ResourceNotFoundException()
    )
    adapter, _ = recognizer(client)

    assert adapter.reset() is False
    assert recognizer(StubRekognitionClient())[0].reset() is True


@pytest.mark.parametrize(
    ("method", "args", "operation", "prefix"),
    [
        ("ensure_ready", (), "create_collection", "Error creando colección: "),
        ("reset", (), "delete_collection", "Error eliminando colección: "),
        ("index_face", (b"i", "e"), "index_faces", "Error indexando rostro: "),
        ("search_face", (b"i",), "search_faces_by_image", "Error buscando rostro: "),
    ],
)
def test_rekognition_aws_errors_keep_legacy_messages(method, args, operation, prefix):
    adapter, _ = recognizer(StubRekognitionClient(**{operation: _client_error(operation)}))

    with pytest.raises(Exception, match=f"^{prefix}") as error:
        getattr(adapter, method)(*args)

    assert "boom" in str(error.value)


def _user():
    return User(
        user_id="u1",
        name="alice",
        email="a@x.com",
        password_hash=None,
        role_id=1,
        area_id=1,
        place_id=1,
        face_id="f",
        role=Role(id=1, name="admin"),
    )


def test_jwt_issue_and_decode_round_trip():
    clock = FixedClock(datetime.now(UTC).replace(microsecond=0))
    tokens = JwtTokenService("secret", expire_minutes=60, clock=clock)

    token = tokens.issue(_user())

    claims = tokens.decode(token)
    assert {k: claims[k] for k in ("user_id", "name", "email", "role")} == {
        "user_id": "u1",
        "name": "alice",
        "email": "a@x.com",
        "role": "admin",
    }
    assert claims["exp"] == int(clock.now().timestamp()) + 3600
    assert jwt.get_unverified_header(token)["alg"] == "HS256"


def test_jwt_decode_rejects_bad_signature_expired_and_missing_user_id():
    tokens = JwtTokenService("secret")
    expired = JwtTokenService(
        "secret", clock=FixedClock(datetime(2000, 1, 1, tzinfo=UTC))
    ).issue(_user())

    for token in (
        JwtTokenService("other").issue(_user()),
        expired,
        jwt.encode({"name": "x"}, "secret", algorithm="HS256"),
        "garbage",
    ):
        with pytest.raises(InvalidTokenError):
            tokens.decode(token)


def test_argon2_hasher():
    hasher = Argon2PasswordHasher()

    hashed = hasher.hash("pw")

    assert hashed.startswith("$argon2")
    assert hasher.verify("pw", hashed)
    assert not hasher.verify("bad", hashed)
    assert not hasher.verify("pw", None)


def test_excel_exporter_writes_rows_and_total():
    rows = [
        ReportRow("alice", "HQ", "Eng", date(2026, 1, 5), time(8, 0), time(16, 30), 8.5),
        ReportRow("bob", "HQ", "", date(2026, 1, 5), time(9, 0), None, None),
    ]

    sheet = load_workbook(ExcelReportExporter().export(rows)).active

    assert [c.value for c in sheet[3]] == [
        "alice", "Eng", "HQ", "2026-01-05", "08:00:00", "16:30:00", 8.5,
    ]
    assert [c.value for c in sheet[4]] == ["bob", None, "HQ", "2026-01-05", "09:00:00", "—", 0]
    assert sheet["A5"].value == "TOTAL HORAS"
    assert sheet["G5"].value == "=SUM(G3:G4)"
    assert sheet.auto_filter.ref == "A2:G4"
    assert sheet.freeze_panes == "A3"


def test_excel_exporter_with_no_rows_has_only_headers():
    sheet = load_workbook(ExcelReportExporter().export([])).active

    assert sheet.max_row == 2
    assert sheet.auto_filter.ref == "A2:G2"


def test_system_clock_today_matches_now():
    clock = SystemClock()

    assert clock.today() == clock.now().date()
