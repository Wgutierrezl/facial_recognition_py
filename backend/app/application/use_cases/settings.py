"""Use cases for the organization-wide settings chosen by an admin."""

from __future__ import annotations

from app.application.ports import SettingsRepository
from app.domain.entities import OrganizationSettings


class GetSettings:
    def __init__(self, settings: SettingsRepository):
        self._settings = settings

    def execute(self) -> OrganizationSettings:
        return self._settings.get()


class UpdateSettings:
    def __init__(self, settings: SettingsRepository):
        self._settings = settings

    def execute(self, time_format: str) -> OrganizationSettings:
        return self._settings.save(OrganizationSettings(time_format=time_format))
