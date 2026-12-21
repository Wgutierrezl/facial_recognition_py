"""Create the first admin of a fresh installation.

Every catalog write is admin-only, so the first admin cannot be created
through the API. This use case runs from the command line instead
(``python -m app.bootstrap_admin``).
"""

from __future__ import annotations

from app.application.dto import BootstrapAdminCommand, RegisterUserCommand
from app.application.ports import AreaRepository, PlaceRepository, RoleRepository
from app.application.use_cases.users import RegisterUser
from app.domain.entities import Area, Place, Role, User
from app.domain.rules import ADMIN_ROLE, EMPLOYEE_ROLE


class BootstrapAdmin:
    def __init__(
        self,
        roles: RoleRepository,
        areas: AreaRepository,
        places: PlaceRepository,
        register: RegisterUser,
    ):
        self._roles = roles
        self._areas = areas
        self._places = places
        self._register = register

    def execute(self, command: BootstrapAdminCommand) -> User:
        """Reuse catalog entries that already exist (by name) and register the admin."""
        self._role(ADMIN_ROLE)
        self._role(EMPLOYEE_ROLE)
        area = self._area(command.area_name)
        place = self._place(command)
        return self._register.execute(
            RegisterUserCommand(
                name=command.name,
                email=command.email,
                password=command.password,
                area_id=area.id,
                place_id=place.id,
                image=command.image,
                role_name=ADMIN_ROLE,
            )
        )

    def _role(self, name: str) -> Role:
        existing = next((role for role in self._roles.list() if role.name == name), None)
        return existing or self._roles.add(Role(id=None, name=name))

    def _area(self, name: str) -> Area:
        existing = next((area for area in self._areas.list() if area.name == name), None)
        return existing or self._areas.add(Area(id=None, name=name))

    def _place(self, command: BootstrapAdminCommand) -> Place:
        existing = next(
            (place for place in self._places.list() if place.name == command.place_name), None
        )
        return existing or self._places.add(
            Place(
                id=None,
                name=command.place_name,
                latitude=command.latitude,
                longitude=command.longitude,
                radius_meters=command.radius_meters,
            )
        )
