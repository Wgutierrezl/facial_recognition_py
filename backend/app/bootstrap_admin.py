"""Create the first admin user from the command line.

Catalog writes and face collection management are admin-only, so a fresh
installation needs one admin created outside the API:

    cd backend
    BOOTSTRAP_ADMIN_PASSWORD=... python -m app.bootstrap_admin \\
        --name "Jane Admin" --email jane@example.com --photo jane.jpg \\
        --latitude 6.25 --longitude -75.56

The password is read from BOOTSTRAP_ADMIN_PASSWORD or prompted for, never
taken as an argument, so it does not end up in the shell history. The
command uses the same settings (.env) as the API.
"""

from __future__ import annotations

import argparse
import os
import sys
from getpass import getpass
from pathlib import Path

from dotenv import load_dotenv

from app.application.dto import BootstrapAdminCommand
from app.config.container import Container
from app.config.settings import get_settings
from app.domain.errors import DomainError, FaceRecognitionUnavailableError


def _parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="python -m app.bootstrap_admin",
        description="Create an admin user, plus the admin and employee roles, "
        "an area and a place when they do not exist yet.",
    )
    parser.add_argument("--name", required=True, help="User name (must be unique).")
    parser.add_argument("--email", required=True)
    parser.add_argument("--photo", required=True, type=Path, help="Face photo of the admin.")
    parser.add_argument("--area", default="Administration", help="Area name (reused if it exists).")
    parser.add_argument("--place", default="Main office", help="Place name (reused if it exists).")
    parser.add_argument("--latitude", required=True, help="Place latitude, for a new place.")
    parser.add_argument("--longitude", required=True, help="Place longitude, for a new place.")
    parser.add_argument(
        "--radius-meters", type=int, default=100, help="Place radius, for a new place."
    )
    return parser.parse_args(argv)


def main(
    argv: list[str] | None = None,
    *,
    container: Container | None = None,
    password: str | None = None,
) -> int:
    args = _parse_args(argv)
    if not args.photo.is_file():
        print(f"error: photo not found: {args.photo}", file=sys.stderr)
        return 1
    password = password or os.environ.get("BOOTSTRAP_ADMIN_PASSWORD") or getpass(
        "Admin password: "
    )
    if not password:
        print("error: the password must not be empty", file=sys.stderr)
        return 1

    if container is None:
        # Export .env values to os.environ so boto3 also sees AWS_* credentials.
        load_dotenv()
        container = Container(get_settings())
    container.init_database()

    command = BootstrapAdminCommand(
        name=args.name,
        email=args.email,
        password=password,
        image=args.photo.read_bytes(),
        area_name=args.area,
        place_name=args.place,
        latitude=args.latitude,
        longitude=args.longitude,
        radius_meters=args.radius_meters,
    )
    with container.session_factory() as session:
        try:
            admin = container.bootstrap_admin(session).execute(command)
        except FaceRecognitionUnavailableError as error:
            print(f"error: {error}: {error.reason}", file=sys.stderr)
            return 1
        # RuntimeError: the face provider failed (models, AWS).
        except (DomainError, RuntimeError) as error:
            print(f"error: {error}", file=sys.stderr)
            return 1

    print(f"Admin created: {admin.email} (user_id {admin.user_id})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
