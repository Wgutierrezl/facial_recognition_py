"""FastAPI application factory (inbound HTTP adapter)."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.adapters.inbound.http.routers import attendance, catalog, rekognition, users


def create_api(container: Any, cors_origins: list[str]) -> FastAPI:
    """Build the API around an already wired container (see app.config.container)."""

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        container.init_database()
        yield

    app = FastAPI(lifespan=lifespan)
    app.state.container = container

    @app.get("/health")
    def health():
        return {"status": "ok"}

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    for router in (
        rekognition.router,
        catalog.roles_router,
        catalog.areas_router,
        catalog.places_router,
        users.router,
        attendance.router,
    ):
        app.include_router(router, prefix="/api")

    return app
