"""Catalog routers: roles, areas and places.

Lists are public because the registration screen needs them before the user
has an account. Creating items is admin-only.
"""

from fastapi import APIRouter, Depends, status

from app.adapters.inbound.http.dependencies import require_roles, use_case
from app.adapters.inbound.http.errors import (
    ADMIN_RESPONSES,
    AUTHENTICATED_RESPONSES,
    error_responses,
)
from app.adapters.inbound.http.schemas import (
    AreaCreate,
    AreaResponse,
    PlaceCreate,
    PlaceResponse,
    RoleCreate,
    RoleResponse,
)
from app.application.use_cases.catalog import AreaUseCases, PlaceUseCases, RoleUseCases
from app.domain.errors import DuplicateNameError

provide_role_use_cases = use_case("role_use_cases")
provide_area_use_cases = use_case("area_use_cases")
provide_place_use_cases = use_case("place_use_cases")

ADMIN_ONLY = [Depends(require_roles("admin"))]
CREATE_RESPONSES = {
    **AUTHENTICATED_RESPONSES,
    **ADMIN_RESPONSES,
    **error_responses(DuplicateNameError),
}

roles_router = APIRouter(prefix="/roles", tags=["Roles"])
areas_router = APIRouter(prefix="/areas", tags=["Areas"])
places_router = APIRouter(prefix="/places", tags=["Places"])


@roles_router.get("", response_model=list[RoleResponse], summary="List roles")
def list_roles(roles: RoleUseCases = Depends(provide_role_use_cases)):
    """All roles. Public. Returns `[]` when there are none."""
    return roles.list()


@roles_router.post(
    "",
    response_model=RoleResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=ADMIN_ONLY,
    responses=CREATE_RESPONSES,
    summary="Create a role",
)
def create_role(data: RoleCreate, roles: RoleUseCases = Depends(provide_role_use_cases)):
    """Admin only. Role names are unique. The `admin` and `employee` roles drive access."""
    return roles.create(data.name)


@areas_router.get("", response_model=list[AreaResponse], summary="List areas")
def list_areas(areas: AreaUseCases = Depends(provide_area_use_cases)):
    """All areas (departments). Public. Returns `[]` when there are none."""
    return areas.list()


@areas_router.post(
    "",
    response_model=AreaResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=ADMIN_ONLY,
    responses=CREATE_RESPONSES,
    summary="Create an area",
)
def create_area(data: AreaCreate, areas: AreaUseCases = Depends(provide_area_use_cases)):
    """Admin only. Area names are unique."""
    return areas.create(data.name)


@places_router.get("", response_model=list[PlaceResponse], summary="List places")
def list_places(places: PlaceUseCases = Depends(provide_place_use_cases)):
    """All work places with their coordinates. Public. Returns `[]` when there are none."""
    return places.list()


@places_router.post(
    "",
    response_model=PlaceResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=ADMIN_ONLY,
    responses=CREATE_RESPONSES,
    summary="Create a place",
)
def create_place(data: PlaceCreate, places: PlaceUseCases = Depends(provide_place_use_cases)):
    """Admin only. Place names are unique."""
    return places.create(
        name=data.name,
        latitude=data.latitude,
        longitude=data.longitude,
        radius_meters=data.radius_meters,
    )
