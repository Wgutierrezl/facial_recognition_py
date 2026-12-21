"""Users router: registration with face, manual/face login, profile lookups."""

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status

from app.adapters.inbound.http.dependencies import get_current_user, require_roles, use_case
from app.adapters.inbound.http.errors import nested, wrapped_internal_error
from app.adapters.inbound.http.schemas import RoleUpdate, SessionData, UserLogin, UserResponse
from app.application.dto import RegisterUserCommand, SessionInfo
from app.application.use_cases.users import (
    ChangeUserRole,
    LoginByFace,
    LoginManually,
    RegisterUser,
    UserQueries,
)
from app.domain.errors import (
    BusinessRuleViolationError,
    InvalidCredentialsError,
    NotFoundError,
    UserNotFoundError,
)

provide_register_user = use_case("register_user")
provide_login_manually = use_case("login_manually")
provide_login_by_face = use_case("login_by_face")
provide_user_queries = use_case("user_queries")
provide_change_user_role = use_case("change_user_role")

router = APIRouter(prefix="/users", tags=["Users"])

_INVALID_CREDENTIALS = nested(status.HTTP_401_UNAUTHORIZED, InvalidCredentialsError.default_message)


def _session_data(session: SessionInfo) -> SessionData:
    return SessionData(
        user_id=session.user_id, name=session.name, rol=session.role, token=session.token
    )


def _uploaded_bytes(parts: list[UploadFile | str] | None) -> tuple[bytes, ...]:
    """Contents of the non-empty uploaded files, skipping empty form parts."""
    contents = (part.file.read() for part in parts or () if not isinstance(part, str))
    return tuple(content for content in contents if content)


@router.post("/registerUser", response_model=UserResponse)
def register_user(
    name: str = Form(...),
    email: str = Form(...),
    password: str = Form(...),
    role_id: int | None = Form(
        None,
        deprecated=True,
        description="Ignored: public registration always creates an employee.",
    ),
    area_id: int = Form(...),
    place_id: int = Form(...),
    file: UploadFile = File(...),
    # Browsers send an unused file input as an empty part (a str here): ignore it.
    extra_files: list[UploadFile | str] | None = File(
        None,
        description="Up to 2 more photos of the same person, to improve recognition.",
    ),
    register: RegisterUser = Depends(provide_register_user),
):
    try:
        return register.execute(
            RegisterUserCommand(
                name=name,
                email=email,
                password=password,
                area_id=area_id,
                place_id=place_id,
                image=file.file.read(),
                extra_images=_uploaded_bytes(extra_files),
            )
        )
    except BusinessRuleViolationError as error:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(error)) from error
    except Exception as error:
        raise wrapped_internal_error(error) from error


@router.post("/searchUserByFace", response_model=SessionData)
def search_user_by_face(
    image: UploadFile = File(...),
    login: LoginByFace = Depends(provide_login_by_face),
):
    try:
        return _session_data(login.execute(image.file.read()))
    except UserNotFoundError as error:
        raise wrapped_internal_error(nested(404, "User not found")) from error
    except Exception as error:
        raise wrapped_internal_error(error) from error


@router.post("/loginManually", response_model=SessionData)
def login_user_manually(
    data: UserLogin,
    login: LoginManually = Depends(provide_login_manually),
):
    try:
        return _session_data(login.execute(data.email, data.password))
    except InvalidCredentialsError as error:
        raise wrapped_internal_error(_INVALID_CREDENTIALS) from error
    except Exception as error:
        raise wrapped_internal_error(error) from error


@router.get("/getAllUsers", response_model=list[UserResponse])
def get_all_users(
    current_user: dict = Depends(get_current_user),
    role: dict = Depends(require_roles("admin")),
    users: UserQueries = Depends(provide_user_queries),
):
    try:
        result = users.list()
    except Exception as error:
        raise wrapped_internal_error(error) from error
    if not result:
        raise wrapped_internal_error(nested(404, "there`s no users in the db"))
    return result


@router.get("/getProfile", response_model=UserResponse)
def get_user_profile(
    current_user: dict = Depends(get_current_user),
    users: UserQueries = Depends(provide_user_queries),
):
    return _get_user_or_fail(users, current_user["user_id"])


@router.get("/getUserById/{user_id}", response_model=UserResponse)
def get_user_by_user_id(
    user_id: str,
    current_user: dict = Depends(get_current_user),
    role: dict = Depends(require_roles("admin")),
    users: UserQueries = Depends(provide_user_queries),
):
    return _get_user_or_fail(users, user_id)


@router.put(
    "/updateUserRole/{user_id}",
    response_model=UserResponse,
    dependencies=[Depends(require_roles("admin"))],
)
def update_user_role(
    user_id: str,
    data: RoleUpdate,
    change_role: ChangeUserRole = Depends(provide_change_user_role),
):
    """Change a user's role. It applies to their next token (next login)."""
    try:
        return change_role.execute(user_id, data.role_id)
    except NotFoundError as error:
        raise HTTPException(status.HTTP_404_NOT_FOUND, str(error)) from error
    except BusinessRuleViolationError as error:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(error)) from error


def _get_user_or_fail(users: UserQueries, user_id: str):
    try:
        return users.get(user_id)
    except UserNotFoundError as error:
        raise wrapped_internal_error(_INVALID_CREDENTIALS) from error
    except Exception as error:
        raise wrapped_internal_error(error) from error
