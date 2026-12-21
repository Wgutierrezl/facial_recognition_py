"""Change a user's role from the server command line.

The API lets an admin promote users but never change an admin's role, so
admins cannot remove each other. Demoting an admin is done here instead:

    cd backend
    python -m app.set_user_role --email jane@example.com --role employee

The system always keeps at least one admin. The command uses the same
settings (.env) as the API, and the change applies from the user's next login.
"""

from __future__ import annotations

import argparse
import sys

from dotenv import load_dotenv

from app.config.container import Container
from app.config.settings import get_settings
from app.domain.errors import DomainError, RoleNotFoundError, UserNotFoundError


def _parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="python -m app.set_user_role",
        description="Change a user's role, including demoting an admin.",
    )
    parser.add_argument("--email", required=True, help="Email of the user to change.")
    parser.add_argument("--role", required=True, help="Name of the new role, e.g. employee.")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None, *, container: Container | None = None) -> int:
    args = _parse_args(argv)
    if container is None:
        load_dotenv()
        container = Container(get_settings())
    container.init_database()

    with container.session_factory() as session:
        try:
            user = next(
                (u for u in container.user_queries(session).list() if u.email == args.email),
                None,
            )
            if user is None:
                raise UserNotFoundError()
            role = next(
                (r for r in container.role_use_cases(session).list() if r.name == args.role),
                None,
            )
            if role is None:
                raise RoleNotFoundError()
            updated = container.change_user_role(session, can_demote_admins=True).execute(
                user.user_id, role.id
            )
        except DomainError as error:
            print(f"error: {error}", file=sys.stderr)
            return 1

    print(f"{updated.email} is now {updated.role.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
