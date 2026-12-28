import pytest

from app.application.use_cases.settings import GetSettings, UpdateSettings
from app.domain.entities import OrganizationSettings
from tests.fakes import InMemorySettingsRepository


def test_get_settings_defaults_to_24_hour_time():
    assert GetSettings(InMemorySettingsRepository()).execute() == OrganizationSettings(
        time_format="24h"
    )


def test_update_settings_saves_the_time_format_and_get_returns_it():
    repository = InMemorySettingsRepository()

    saved = UpdateSettings(repository).execute(time_format="12h")

    assert saved == OrganizationSettings(time_format="12h")
    assert GetSettings(repository).execute().time_format == "12h"


def test_organization_settings_reject_an_unknown_time_format():
    with pytest.raises(ValueError, match="time_format"):
        OrganizationSettings(time_format="13h")
