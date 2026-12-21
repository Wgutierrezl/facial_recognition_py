"""Routers for roles, areas and places.

Legacy contract: any failure (including "not found" and duplicate names) is
reported as 500 "Internal Server Error"; only /areas/getAllAreas returns []
when empty.
"""

from fastapi import APIRouter, Depends

from app.adapters.inbound.http.dependencies import require_roles, use_case
from app.adapters.inbound.http.errors import internal_error
from app.adapters.inbound.http.schemas import (
    AreaCreated,
    AreaResponse,
    PlaceCreated,
    PlaceResponse,
    RoleCreated,
    RoleResponse,
)
from app.application.use_cases.catalog import AreaUseCases, PlaceUseCases, RoleUseCases

provide_role_use_cases = use_case("role_use_cases")
provide_area_use_cases = use_case("area_use_cases")
provide_place_use_cases = use_case("place_use_cases")

roles_router = APIRouter(prefix="/roles", tags=["Roles"])
areas_router = APIRouter(prefix="/areas", tags=["Areas"])
places_router = APIRouter(prefix="/places", tags=["Places"])


# --- Roles -------------------------------------------------------------------


@roles_router.post(
    "/createRole", response_model=RoleResponse, dependencies=[Depends(require_roles("admin"))]
)
def create_role(data: RoleCreated, roles: RoleUseCases = Depends(provide_role_use_cases)):
    try:
        return roles.create(data.name)
    except Exception as error:
        raise internal_error() from error


@roles_router.get("/getRoleById/{role_id}", response_model=RoleResponse)
def get_role_by_id(role_id: int, roles: RoleUseCases = Depends(provide_role_use_cases)):
    try:
        return roles.get(role_id)
    except Exception as error:
        raise internal_error() from error


@roles_router.get("/getAllRoles", response_model=list[RoleResponse])
def get_all_roles(roles: RoleUseCases = Depends(provide_role_use_cases)):
    try:
        result = roles.list()
    except Exception as error:
        raise internal_error() from error
    if not result:
        raise internal_error()
    return result


# --- Areas -------------------------------------------------------------------


@areas_router.post(
    "/createArea", response_model=AreaResponse, dependencies=[Depends(require_roles("admin"))]
)
def create_area(data: AreaCreated, areas: AreaUseCases = Depends(provide_area_use_cases)):
    try:
        return areas.create(data.name)
    except Exception as error:
        raise internal_error() from error


@areas_router.get("/getAreaById/{area_id}", response_model=AreaResponse)
def get_area_by_id(area_id: int, areas: AreaUseCases = Depends(provide_area_use_cases)):
    try:
        return areas.get(area_id)
    except Exception as error:
        raise internal_error() from error


@areas_router.get("/getAllAreas", response_model=list[AreaResponse])
def get_all_areas(areas: AreaUseCases = Depends(provide_area_use_cases)):
    try:
        return areas.list()
    except Exception as error:
        raise internal_error() from error


# --- Places ------------------------------------------------------------------


@places_router.post(
    "/createPlace", response_model=PlaceResponse, dependencies=[Depends(require_roles("admin"))]
)
def create_place(data: PlaceCreated, places: PlaceUseCases = Depends(provide_place_use_cases)):
    try:
        return places.create(
            name=data.name,
            latitude=data.latitude,
            longitude=data.longitude,
            radius_meters=data.radius_meters,
        )
    except Exception as error:
        raise internal_error() from error


@places_router.get("/getPlaceById/{place_id}", response_model=PlaceResponse)
def get_place_by_id(place_id: int, places: PlaceUseCases = Depends(provide_place_use_cases)):
    try:
        return places.get(place_id)
    except Exception as error:
        raise internal_error() from error


@places_router.get("/getAllPlaces", response_model=list[PlaceResponse])
def get_all_places(places: PlaceUseCases = Depends(provide_place_use_cases)):
    try:
        result = places.list()
    except Exception as error:
        raise internal_error() from error
    if not result:
        raise internal_error()
    return result
