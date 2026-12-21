"""Reset the face gallery from the server command line.

Deletes every registered face (the Rekognition collection, or the local
embeddings with FACE_PROVIDER=opencv). User accounts stay, but nobody can log
in or check in by face until they enroll again. There is no HTTP endpoint for
this on purpose:

    cd backend
    python -m app.reset_face_gallery --yes

The command uses the same settings (.env) as the API.
"""

from __future__ import annotations

import argparse
import sys

from dotenv import load_dotenv

from app.config.container import Container
from app.config.settings import get_settings
from app.domain.errors import FaceRecognitionUnavailableError


def _parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="python -m app.reset_face_gallery",
        description="Delete every registered face. User accounts are kept.",
    )
    parser.add_argument(
        "--yes", action="store_true", required=True, help="Confirm the reset (required)."
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None, *, container: Container | None = None) -> int:
    _parse_args(argv)
    if container is None:
        load_dotenv()
        container = Container(get_settings())

    try:
        had_faces = container.reset_face_gallery().execute()
    except FaceRecognitionUnavailableError as error:
        print(f"error: {error}: {error.reason}", file=sys.stderr)
        return 1
    # RuntimeError: the face provider failed (AWS).
    except RuntimeError as error:
        print(f"error: {error}", file=sys.stderr)
        return 1

    if had_faces:
        print("Face gallery reset. Registered users must enroll their face again.")
    else:
        print("The face gallery was already empty.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
