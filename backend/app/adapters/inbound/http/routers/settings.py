"""Settings router: organization-wide settings such as the time format.

Every signed-in user reads them so the apps show times the same way;
only admins change them.
"""

from fastapi import APIRouter, Depends

from app.adapters.inbound.http.dependencies import get_current_user, require_roles, use_case
from app.adapters.inbound.http.errors import ADMIN_RESPONSES, AUTHENTICATED_RESPONSES
from app.adapters.inbound.http.schemas import SettingsResponse, SettingsUpdate
from app.application.use_cases.settings import GetSettings, UpdateSettings

provide_get_settings = use_case("get_settings")
provide_update_settings = use_case("update_settings")

ADMIN_ONLY = [Depends(require_roles("admin"))]

router = APIRouter(
    prefix="/settings",
    tags=["Settings"],
    dependencies=[Depends(get_current_user)],
    responses=AUTHENTICATED_RESPONSES,
)


@router.get("", response_model=SettingsResponse, summary="Get the organization settings")
def get_settings(settings: GetSettings = Depends(provide_get_settings)):
    """Any signed-in user. `time_format` is `24h` until an admin changes it."""
    return settings.execute()


@router.put(
    "",
    response_model=SettingsResponse,
    dependencies=ADMIN_ONLY,
    responses=ADMIN_RESPONSES,
    summary="Change the organization settings",
)
def update_settings(
    data: SettingsUpdate, settings: UpdateSettings = Depends(provide_update_settings)
):
    """Admin only. `time_format` is `12h` or `24h` and applies to every user.

    Any other value returns `422`.
    """
    return settings.execute(time_format=data.time_format)
