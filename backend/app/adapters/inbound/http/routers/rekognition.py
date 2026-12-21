"""Face collection administration endpoints (no authentication, as in the legacy API)."""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from app.adapters.inbound.http.dependencies import get_container, require_roles
from app.application.use_cases.face_collection import ManageFaceCollection

router = APIRouter(
    prefix="/rekognition",
    tags=["Rekognition"],
    dependencies=[Depends(require_roles("admin"))],
)


def provide_face_collection(container: Any = Depends(get_container)) -> ManageFaceCollection:
    return container.face_collection()


@router.post("/createCollection")
def create_collection(collection: ManageFaceCollection = Depends(provide_face_collection)):
    try:
        collection.create()
    except Exception as error:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(error)) from error
    return {"message": "collection created", "status": True}


@router.delete("/deleteCollection")
def delete_collection(collection: ManageFaceCollection = Depends(provide_face_collection)):
    try:
        collection.delete()
    except Exception as error:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(error)) from error
    return {"message": "collection delete correctly", "status": True}
