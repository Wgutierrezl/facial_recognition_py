"""FastAPI application factory (inbound HTTP adapter)."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.adapters.inbound.http.errors import install_error_handlers
from app.adapters.inbound.http.routers import attendance, auth, catalog, settings, users
from app.adapters.inbound.http.schemas import HealthResponse

DESCRIPTION = """
Attendance control with face recognition.

**How to use it**

1. An admin creates the catalog: areas, places and roles (`admin`, `employee`).
2. People sign up with `POST /api/auth/register` and a face photo. They are employees.
3. They log in with `POST /api/auth/login` (email and password) or
   `POST /api/auth/login/face` (photo). Both return a JWT.
4. Click **Authorize** and paste the token. Then check in and out with a face
   photo under `/api/attendance`.

**Errors** always look like `{"detail": "<message>"}`:
`400` business rule, `401` not authenticated or wrong credentials, `403` role not
allowed, `404` not found, `409` already exists, `422` invalid input or no face in
the photo, `503` face recognition not configured.
"""

TAGS = [
    {"name": "Auth", "description": "Sign up and log in. Public."},
    {"name": "Users", "description": "Your profile, and user administration (admin)."},
    {"name": "Attendance", "description": "Check-in and check-out by face, history and reports."},
    {"name": "Roles", "description": "Roles. Listing is public; creating is admin-only."},
    {
        "name": "Areas",
        "description": "Areas (departments). Listing is public; creating is admin-only.",
    },
    {"name": "Places", "description": "Work places. Listing is public; creating is admin-only."},
    {
        "name": "Settings",
        "description": (
            "Organization-wide settings. Any signed-in user reads them; admins change them."
        ),
    },
    {"name": "Health", "description": "Liveness probe."},
]


def create_api(container: Any, cors_origins: list[str]) -> FastAPI:
    """Build the API around an already wired container (see app.config.container)."""

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        container.init_database()
        yield

    app = FastAPI(
        title="Facial Recognition Attendance API",
        version="2.0.0",
        description=DESCRIPTION,
        openapi_tags=TAGS,
        lifespan=lifespan,
    )
    app.state.container = container
    install_error_handlers(app)

    @app.get("/health", response_model=HealthResponse, tags=["Health"], summary="Health check")
    def health():
        """Returns `{"status": "ok"}` while the API is up. It does not check the database."""
        return {"status": "ok"}

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    for router in (
        auth.router,
        users.router,
        attendance.router,
        catalog.roles_router,
        catalog.areas_router,
        catalog.places_router,
        settings.router,
    ):
        app.include_router(router, prefix="/api")

    return app
