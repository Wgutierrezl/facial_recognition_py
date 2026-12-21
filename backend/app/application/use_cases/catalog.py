"""Use cases for the reference catalogs: roles, areas and places."""

from __future__ import annotations

from app.application.ports import AreaRepository, PlaceRepository, RoleRepository
from app.domain.entities import Area, Place, Role
from app.domain.errors import AreaNotFoundError, PlaceNotFoundError, RoleNotFoundError


class RoleUseCases:
    def __init__(self, roles: RoleRepository):
        self._roles = roles

    def create(self, name: str) -> Role:
        return self._roles.add(Role(id=None, name=name))

    def get(self, role_id: int) -> Role:
        role = self._roles.get(role_id)
        if role is None:
            raise RoleNotFoundError()
        return role

    def list(self) -> list[Role]:
        return self._roles.list()


class AreaUseCases:
    def __init__(self, areas: AreaRepository):
        self._areas = areas

    def create(self, name: str) -> Area:
        return self._areas.add(Area(id=None, name=name))

    def get(self, area_id: int) -> Area:
        area = self._areas.get(area_id)
        if area is None:
            raise AreaNotFoundError()
        return area

    def list(self) -> list[Area]:
        return self._areas.list()


class PlaceUseCases:
    def __init__(self, places: PlaceRepository):
        self._places = places

    def create(self, name: str, latitude: str, longitude: str, radius_meters: int) -> Place:
        return self._places.add(
            Place(
                id=None,
                name=name,
                latitude=latitude,
                longitude=longitude,
                radius_meters=radius_meters,
            )
        )

    def get(self, place_id: int) -> Place:
        place = self._places.get(place_id)
        if place is None:
            raise PlaceNotFoundError()
        return place

    def list(self) -> list[Place]:
        return self._places.list()
