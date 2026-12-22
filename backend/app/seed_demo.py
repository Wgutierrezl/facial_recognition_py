"""Fill the development database with demo data, so the app is not empty.

    cd backend
    SEED_DEMO_PASSWORD=... python -m app.seed_demo

Creates 3 places, 4 areas, 8 employees (emails ending in @demo.local) and their
attendance for the last 2 working weeks, plus open shifts today. Running it
again adds nothing. Demo employees log in with the password; they have no face
in the gallery and no photo.

It only runs with ENVIRONMENT=development. The password is read from
SEED_DEMO_PASSWORD or prompted for, never taken as an argument.
"""

from __future__ import annotations

import argparse
import os
import sys
from getpass import getpass

from dotenv import load_dotenv

from app.application.use_cases.demo_seed import DEMO_EMPLOYEES
from app.config.container import Container
from app.config.settings import get_settings

__all__ = ["DEMO_EMPLOYEES", "main"]


def main(
    argv: list[str] | None = None,
    *,
    container: Container | None = None,
    password: str | None = None,
) -> int:
    argparse.ArgumentParser(
        prog="python -m app.seed_demo",
        description="Fill a development database with demo places, areas, employees "
        "and attendance.",
    ).parse_args(argv)

    if container is None:
        load_dotenv()
        container = Container(get_settings())
    if container.settings.environment != "development":
        print(
            "error: the demo seed only runs in development "
            f"(ENVIRONMENT is {container.settings.environment!r})",
            file=sys.stderr,
        )
        return 1

    password = (
        password
        or os.environ.get("SEED_DEMO_PASSWORD")
        or getpass("Password for the demo employees: ")
    )
    if not password:
        print("error: the password must not be empty", file=sys.stderr)
        return 1

    container.init_database()
    with container.session_factory() as session:
        summary = container.seed_demo_data(session).execute(password)

    print(
        f"Demo data: {summary.places} places, {summary.areas} areas, "
        f"{summary.employees} employees, {summary.attendances} attendance records added."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
