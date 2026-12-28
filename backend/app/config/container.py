"""Composition root: wires outbound adapters into use cases.

This is the only module that knows every concrete adapter. Tests build a
Container with fakes (face recognizer, clock, in-memory engine) instead of
patching modules.
"""

from __future__ import annotations

from collections.abc import Callable

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.adapters.outbound.aws.rekognition import RekognitionFaceRecognizer
from app.adapters.outbound.excel.attendance_report import ExcelReportExporter
from app.adapters.outbound.opencv.face_recognizer import OpenCvFaceRecognizer
from app.adapters.outbound.security.argon2_hasher import Argon2PasswordHasher
from app.adapters.outbound.security.jwt_tokens import JwtTokenService
from app.adapters.outbound.sqlalchemy.models import Base
from app.adapters.outbound.sqlalchemy.repositories import (
    SqlAlchemyAreaRepository,
    SqlAlchemyAttendanceRepository,
    SqlAlchemyFaceEmbeddingStore,
    SqlAlchemyPlaceRepository,
    SqlAlchemyRoleRepository,
    SqlAlchemySettingsRepository,
    SqlAlchemyUserRepository,
)
from app.adapters.outbound.storage.local import LocalPhotoStorage
from app.adapters.outbound.storage.s3 import S3PhotoStorage
from app.adapters.outbound.system.clock import SystemClock
from app.application.ports import (
    Clock,
    FaceRecognizer,
    PasswordHasher,
    PhotoStorage,
    ReportExporter,
    TokenService,
)
from app.application.use_cases.attendance import (
    AttendanceQueries,
    AttendanceReport,
    RegisterEntrance,
    RegisterExit,
)
from app.application.use_cases.bootstrap import BootstrapAdmin
from app.application.use_cases.catalog import AreaUseCases, PlaceUseCases, RoleUseCases
from app.application.use_cases.demo_seed import SeedDemoData
from app.application.use_cases.face_gallery import ResetFaceGallery
from app.application.use_cases.settings import GetSettings, UpdateSettings
from app.application.use_cases.users import (
    ChangeUserRole,
    GetUserPhoto,
    LoginByFace,
    LoginManually,
    RegisterUser,
    UserQueries,
)
from app.config.settings import Settings
from app.domain.errors import FaceRecognitionUnavailableError


class UnconfiguredFaceRecognizer:
    """Placeholder when the face provider cannot be built.

    The API still starts; only face features fail, with an explicit message.
    """

    # Let extra photos reach the first face call, which reports the real reason.
    supports_extra_images = True

    def __init__(self, reason: str):
        self.reason = reason

    def _fail(self, *_args, **_kwargs):
        raise FaceRecognitionUnavailableError(self.reason)

    ensure_ready = reset = index_face = search_face = _fail


def build_engine(settings: Settings) -> Engine:
    url = settings.sqlalchemy_url
    if url.startswith("sqlite"):
        return create_engine(url, connect_args={"check_same_thread": False})

    connect_args = {}
    if settings.database_ssl_ca is not None:
        if not settings.database_ssl_ca.exists():
            raise FileNotFoundError(
                f"DATABASE_SSL_CA file not found: {settings.database_ssl_ca}. "
                "Download the RDS CA bundle, or set DATABASE_SSL_CA to an empty value "
                "to connect without a custom CA."
            )
        connect_args["ssl"] = {"ca": str(settings.database_ssl_ca)}
    return create_engine(
        url, pool_pre_ping=True, pool_recycle=3600, connect_args=connect_args, echo=False
    )


def build_face_recognizer(
    settings: Settings, session_factory: Callable[[], Session] | None = None
) -> FaceRecognizer:
    if settings.face_provider == "opencv":
        # Embeddings live in the application database (face_embeddings table).
        if session_factory is None:
            session_factory = sessionmaker(bind=build_engine(settings))
        return OpenCvFaceRecognizer(
            SqlAlchemyFaceEmbeddingStore(session_factory),
            detector_model_path=settings.opencv_detector_model_path,
            recognizer_model_path=settings.opencv_recognizer_model_path,
            cosine_threshold=settings.opencv_cosine_threshold,
        )
    if not settings.rekognition_collection_id:
        return UnconfiguredFaceRecognizer(
            "REKOGNITION_COLLECTION_ID environment variable is not set"
        )
    return RekognitionFaceRecognizer(
        settings.rekognition_collection_id,
        settings.rekognition_region,
        threshold=settings.rekognition_face_match_threshold,
    )


def build_photo_storage(settings: Settings) -> PhotoStorage:
    if settings.photo_storage == "s3":
        if not settings.s3_bucket:
            raise ValueError("S3_BUCKET environment variable is not set (PHOTO_STORAGE=s3)")
        return S3PhotoStorage(
            settings.s3_bucket,
            endpoint_url=settings.s3_endpoint_url,
            region_name=settings.s3_region,
        )
    return LocalPhotoStorage(settings.photo_storage_dir)


class Container:
    def __init__(
        self,
        settings: Settings,
        *,
        engine: Engine | None = None,
        face_recognizer: FaceRecognizer | None = None,
        clock: Clock | None = None,
        password_hasher: PasswordHasher | None = None,
        token_service: TokenService | None = None,
        report_exporter: ReportExporter | None = None,
        photo_storage: PhotoStorage | None = None,
    ):
        self.settings = settings
        self.engine = engine or build_engine(settings)
        self.session_factory = sessionmaker(bind=self.engine, autocommit=False, autoflush=False)
        self.face_recognizer = face_recognizer or build_face_recognizer(
            settings, self.session_factory
        )
        self.clock = clock or SystemClock()
        self.password_hasher = password_hasher or Argon2PasswordHasher()
        self.token_service = token_service or JwtTokenService(
            settings.jwt_secret_key,
            algorithm=settings.jwt_algorithm,
            expire_minutes=settings.jwt_expire_minutes,
        )
        self.report_exporter = report_exporter or ExcelReportExporter()
        self.photo_storage = photo_storage or build_photo_storage(settings)

    def init_database(self) -> None:
        """Create missing tables (there are no migrations yet)."""
        Base.metadata.create_all(bind=self.engine)

    # --- Use case factories (one unit of work = one SQLAlchemy session) -----

    def role_use_cases(self, session: Session) -> RoleUseCases:
        return RoleUseCases(SqlAlchemyRoleRepository(session))

    def area_use_cases(self, session: Session) -> AreaUseCases:
        return AreaUseCases(SqlAlchemyAreaRepository(session))

    def place_use_cases(self, session: Session) -> PlaceUseCases:
        return PlaceUseCases(SqlAlchemyPlaceRepository(session))

    def register_user(self, session: Session) -> RegisterUser:
        return RegisterUser(
            SqlAlchemyUserRepository(session),
            SqlAlchemyRoleRepository(session),
            self.face_recognizer,
            self.password_hasher,
            self.photo_storage,
        )

    def bootstrap_admin(self, session: Session) -> BootstrapAdmin:
        return BootstrapAdmin(
            SqlAlchemyRoleRepository(session),
            SqlAlchemyAreaRepository(session),
            SqlAlchemyPlaceRepository(session),
            self.register_user(session),
        )

    def seed_demo_data(self, session: Session) -> SeedDemoData:
        users = SqlAlchemyUserRepository(session)
        return SeedDemoData(
            SqlAlchemyRoleRepository(session),
            SqlAlchemyAreaRepository(session),
            SqlAlchemyPlaceRepository(session),
            users,
            SqlAlchemyAttendanceRepository(session),
            self.password_hasher,
            self.clock,
        )

    def login_manually(self, session: Session) -> LoginManually:
        return LoginManually(
            SqlAlchemyUserRepository(session), self.password_hasher, self.token_service
        )

    def login_by_face(self, session: Session) -> LoginByFace:
        return LoginByFace(
            SqlAlchemyUserRepository(session), self.face_recognizer, self.token_service
        )

    def change_user_role(
        self, session: Session, *, can_demote_admins: bool = False
    ) -> ChangeUserRole:
        return ChangeUserRole(
            SqlAlchemyUserRepository(session),
            SqlAlchemyRoleRepository(session),
            can_demote_admins=can_demote_admins,
        )

    def user_queries(self, session: Session) -> UserQueries:
        return UserQueries(SqlAlchemyUserRepository(session))

    def get_user_photo(self, session: Session) -> GetUserPhoto:
        return GetUserPhoto(self.photo_storage)

    def get_settings(self, session: Session) -> GetSettings:
        return GetSettings(SqlAlchemySettingsRepository(session))

    def update_settings(self, session: Session) -> UpdateSettings:
        return UpdateSettings(SqlAlchemySettingsRepository(session))

    def register_entrance(self, session: Session) -> RegisterEntrance:
        return RegisterEntrance(
            SqlAlchemyAttendanceRepository(session),
            SqlAlchemyUserRepository(session),
            self.face_recognizer,
            self.clock,
        )

    def register_exit(self, session: Session) -> RegisterExit:
        return RegisterExit(
            SqlAlchemyAttendanceRepository(session),
            SqlAlchemyUserRepository(session),
            self.face_recognizer,
            self.clock,
        )

    def attendance_queries(self, session: Session) -> AttendanceQueries:
        return AttendanceQueries(SqlAlchemyAttendanceRepository(session), self.clock)

    def attendance_report(self, session: Session) -> AttendanceReport:
        return AttendanceReport(SqlAlchemyAttendanceRepository(session), self.report_exporter)

    def reset_face_gallery(self) -> ResetFaceGallery:
        return ResetFaceGallery(self.face_recognizer)
