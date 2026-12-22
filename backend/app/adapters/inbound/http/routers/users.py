"""Users router: the signed-in user's profile and user administration."""

from fastapi import APIRouter, Depends, Response

from app.adapters.inbound.http.dependencies import get_current_user, require_roles, use_case
from app.adapters.inbound.http.errors import (
    ADMIN_RESPONSES,
    AUTHENTICATED_RESPONSES,
    error_responses,
)
from app.adapters.inbound.http.schemas import RoleUpdate, UserResponse
from app.application.use_cases.users import ChangeUserRole, GetUserPhoto, UserQueries
from app.domain.errors import (
    AdminDemotionNotAllowedError,
    LastAdminRoleError,
    RoleNotFoundError,
    UserNotFoundError,
    UserPhotoNotFoundError,
)

provide_user_queries = use_case("user_queries")
provide_change_user_role = use_case("change_user_role")
provide_get_user_photo = use_case("get_user_photo")

ADMIN_ONLY = [Depends(require_roles("admin"))]

router = APIRouter(
    prefix="/users",
    tags=["Users"],
    dependencies=[Depends(get_current_user)],
    responses=AUTHENTICATED_RESPONSES,
)


@router.get(
    "",
    response_model=list[UserResponse],
    dependencies=ADMIN_ONLY,
    responses=ADMIN_RESPONSES,
    summary="List users",
)
def list_users(users: UserQueries = Depends(provide_user_queries)):
    """Admin only. Returns `[]` when there are none."""
    return users.list()


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get my profile",
    responses=error_responses(UserNotFoundError),
)
def get_my_profile(
    claims: dict = Depends(get_current_user),
    users: UserQueries = Depends(provide_user_queries),
):
    """The user of the token, with role, area and place."""
    return users.get(claims["user_id"])


@router.get(
    "/{user_id}",
    response_model=UserResponse,
    dependencies=ADMIN_ONLY,
    summary="Get a user",
    responses={**ADMIN_RESPONSES, **error_responses(UserNotFoundError)},
)
def get_user(user_id: str, users: UserQueries = Depends(provide_user_queries)):
    """Admin only. One user by `user_id`, with role, area and place."""
    return users.get(user_id)


@router.get(
    "/{user_id}/photo",
    response_class=Response,
    dependencies=ADMIN_ONLY,
    summary="Get a user's photo",
    responses={
        200: {
            "description": "The photo, with the media type it was uploaded with.",
            "content": {"image/*": {"schema": {"type": "string", "format": "binary"}}},
        },
        **ADMIN_RESPONSES,
        **error_responses(UserPhotoNotFoundError),
    },
)
def get_user_photo(user_id: str, get_photo: GetUserPhoto = Depends(provide_get_user_photo)):
    """Admin only. The face photo the user registered with (`file` of
    `POST /api/auth/register`). Users registered before photos were kept have none
    and get `404`. Send the token in the `Authorization` header."""
    photo = get_photo.execute(user_id)
    return Response(
        content=photo.image,
        media_type=photo.content_type,
        headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store"},
    )


@router.patch(
    "/{user_id}/role",
    response_model=UserResponse,
    dependencies=ADMIN_ONLY,
    summary="Change a user's role",
    responses={
        **ADMIN_RESPONSES,
        **error_responses(
            AdminDemotionNotAllowedError, LastAdminRoleError, UserNotFoundError, RoleNotFoundError
        ),
    },
)
def change_role(
    user_id: str,
    data: RoleUpdate,
    change_user_role: ChangeUserRole = Depends(provide_change_user_role),
):
    """Admin only. Promotes an employee or changes a non-admin role. An admin's role
    can only be changed on the server with `python -m app.set_user_role`.

    The change applies from the user's next login; their current token keeps the old role.
    """
    return change_user_role.execute(user_id, data.role_id)
