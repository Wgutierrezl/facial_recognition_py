"""Users router: the signed-in user's profile and user administration."""

from fastapi import APIRouter, Depends

from app.adapters.inbound.http.dependencies import get_current_user, require_roles, use_case
from app.adapters.inbound.http.errors import (
    ADMIN_RESPONSES,
    AUTHENTICATED_RESPONSES,
    error_responses,
)
from app.adapters.inbound.http.schemas import RoleUpdate, UserResponse
from app.application.use_cases.users import ChangeUserRole, UserQueries
from app.domain.errors import (
    AdminDemotionNotAllowedError,
    LastAdminRoleError,
    RoleNotFoundError,
    UserNotFoundError,
)

provide_user_queries = use_case("user_queries")
provide_change_user_role = use_case("change_user_role")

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
