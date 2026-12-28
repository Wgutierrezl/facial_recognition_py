"""Auth router: public registration with a face photo, and login by password or face."""

from fastapi import APIRouter, Depends, File, Form, UploadFile, status

from app.adapters.inbound.http.dependencies import use_case
from app.adapters.inbound.http.errors import error_responses
from app.adapters.inbound.http.schemas import LoginRequest, SessionResponse, UserResponse
from app.application.dto import DEFAULT_PHOTO_CONTENT_TYPE, RegisterUserCommand, SessionInfo
from app.application.use_cases.users import LoginByFace, LoginManually, RegisterUser
from app.domain.errors import (
    EmailAlreadyRegisteredError,
    EnrollmentPhotosMismatchError,
    FaceAlreadyRegisteredError,
    FaceRecognitionUnavailableError,
    InvalidCredentialsError,
    MultiPhotoEnrollmentNotSupportedError,
    NoFaceDetectedError,
    TooManyEnrollmentPhotosError,
    UnknownFaceError,
)

provide_register_user = use_case("register_user")
provide_login_manually = use_case("login_manually")
provide_login_by_face = use_case("login_by_face")

router = APIRouter(prefix="/auth", tags=["Auth"])


def session_response(session: SessionInfo) -> SessionResponse:
    return SessionResponse(
        user_id=session.user_id, name=session.name, role=session.role, token=session.token
    )


def uploaded_bytes(parts: list[UploadFile | str] | None) -> tuple[bytes, ...]:
    """Contents of the non-empty uploaded files, skipping empty form parts."""
    contents = (part.file.read() for part in parts or () if not isinstance(part, str))
    return tuple(content for content in contents if content)


PHOTO_CONTENT_TYPES = frozenset({"image/jpeg", "image/png", "image/webp", "image/heic"})


def photo_content_type(upload: UploadFile) -> str:
    """The upload's media type when it is a known photo type, otherwise image/jpeg.

    The stored type is later served back as Content-Type, so only photo types are
    kept: text/html or image/svg+xml, for example, are never echoed to the browser.
    """
    content_type = (upload.content_type or "").split(";")[0].strip().lower()
    return content_type if content_type in PHOTO_CONTENT_TYPES else DEFAULT_PHOTO_CONTENT_TYPE


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register an employee with a face photo",
    responses=error_responses(
        TooManyEnrollmentPhotosError,
        EnrollmentPhotosMismatchError,
        MultiPhotoEnrollmentNotSupportedError,
        EmailAlreadyRegisteredError,
        FaceAlreadyRegisteredError,
        NoFaceDetectedError,
        FaceRecognitionUnavailableError,
    ),
)
def register(
    name: str = Form(..., examples=["Ana Gomez"]),
    email: str = Form(..., examples=["ana@example.com"]),
    password: str = Form(..., examples=["a-strong-password"]),
    area_id: int = Form(..., description="See GET /api/areas.", examples=[1]),
    place_id: int = Form(..., description="See GET /api/places.", examples=[1]),
    file: UploadFile = File(..., description="A clear, frontal photo of the face."),
    # Browsers send an unused file input as an empty part (a str here): ignore it.
    extra_files: list[UploadFile | str] | None = File(
        None,
        description="Up to 2 more photos of the same person, to improve recognition. "
        "Only supported with FACE_PROVIDER=opencv.",
    ),
    register_user: RegisterUser = Depends(provide_register_user),
):
    """Public sign-up (multipart form). The new user is always an **employee**: an
    admin can promote them later with `PATCH /api/users/{user_id}/role`.

    The face in `file` is added to the face gallery so the user can log in and
    check in by face. Each face can belong to one user only. `file` is also kept
    as the user's photo (admins read it with `GET /api/users/{user_id}/photo`);
    `extra_files` are not kept.
    """
    return register_user.execute(
        RegisterUserCommand(
            name=name,
            email=email,
            password=password,
            area_id=area_id,
            place_id=place_id,
            image=file.file.read(),
            extra_images=uploaded_bytes(extra_files),
            image_content_type=photo_content_type(file),
        )
    )


@router.post(
    "/login",
    response_model=SessionResponse,
    summary="Log in with email and password",
    responses=error_responses(InvalidCredentialsError),
)
def login(data: LoginRequest, login_manually: LoginManually = Depends(provide_login_manually)):
    """Returns a JWT. Send it as `Authorization: Bearer <token>`. In Swagger UI, use
    the **Authorize** button. The role inside the token is fixed until the next login."""
    return session_response(login_manually.execute(data.email, data.password))


@router.post(
    "/login/face",
    response_model=SessionResponse,
    summary="Log in with a face photo",
    responses=error_responses(UnknownFaceError, FaceRecognitionUnavailableError),
)
def login_with_face(
    image: UploadFile = File(..., description="A photo of the face of a registered user."),
    login_by_face: LoginByFace = Depends(provide_login_by_face),
):
    """Finds the user whose registered face matches the photo and returns a JWT."""
    return session_response(login_by_face.execute(image.file.read()))
