"""Attendance router: check-in/out with face verification, queries and Excel report."""

from datetime import date

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from fastapi.responses import StreamingResponse

from app.adapters.inbound.http.dependencies import get_current_user, require_roles, use_case
from app.adapters.inbound.http.errors import (
    ADMIN_RESPONSES,
    AUTHENTICATED_RESPONSES,
    error_responses,
)
from app.adapters.inbound.http.schemas import AttendanceResponse
from app.application.dto import AttendanceFilter
from app.application.use_cases.attendance import (
    AttendanceQueries,
    AttendanceReport,
    RegisterEntrance,
    RegisterExit,
)
from app.domain.errors import (
    EntranceAlreadyRegisteredError,
    FaceMismatchError,
    FaceNotRecognizedError,
    FaceRecognitionUnavailableError,
    NoAttendanceForFiltersError,
    NoAttendanceTodayError,
    NoOpenAttendanceError,
)

XLSX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

provide_register_entrance = use_case("register_entrance")
provide_register_exit = use_case("register_exit")
provide_attendance_queries = use_case("attendance_queries")
provide_attendance_report = use_case("attendance_report")

ADMIN_ONLY = [Depends(require_roles("admin"))]
FACE_CHECK_ERRORS = (
    FaceNotRecognizedError,
    FaceMismatchError,
    FaceRecognitionUnavailableError,
)

router = APIRouter(
    prefix="/attendance",
    tags=["Attendance"],
    dependencies=[Depends(get_current_user)],
    responses=AUTHENTICATED_RESPONSES,
)


def attendance_filter(
    user_id: str | None = Query(None, description="Only this user."),
    place_id: int | None = Query(None, description="Only this place.", examples=[1]),
    area_id: int | None = Query(None, description="Only users of this area.", examples=[1]),
    from_date: date | None = Query(
        None, alias="from", description="First work date, inclusive.", examples=["2026-12-01"]
    ),
    to_date: date | None = Query(
        None, alias="to", description="Last work date, inclusive.", examples=["2026-12-31"]
    ),
) -> AttendanceFilter:
    return AttendanceFilter(
        user_id=user_id,
        place_id=place_id,
        area_id=area_id,
        start_date=from_date,
        end_date=to_date,
    )


@router.post(
    "/check-in",
    response_model=AttendanceResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Check in with a face photo",
    responses=error_responses(EntranceAlreadyRegisteredError, *FACE_CHECK_ERRORS),
)
def check_in(
    place_id: int = Form(..., description="Where the user is checking in.", examples=[1]),
    image: UploadFile = File(..., description="A photo of the signed-in user's face."),
    claims: dict = Depends(get_current_user),
    register_entrance: RegisterEntrance = Depends(provide_register_entrance),
):
    """Starts today's attendance of the signed-in user. The photo must show the
    face registered for that user. One check-in per day."""
    return register_entrance.execute(claims["user_id"], place_id, image.file.read())


@router.post(
    "/check-out",
    response_model=AttendanceResponse,
    summary="Check out with a face photo",
    responses=error_responses(NoOpenAttendanceError, *FACE_CHECK_ERRORS),
)
def check_out(
    image: UploadFile = File(..., description="A photo of the signed-in user's face."),
    claims: dict = Depends(get_current_user),
    register_exit: RegisterExit = Depends(provide_register_exit),
):
    """Closes today's open check-in and computes `total_hours`."""
    return register_exit.execute(claims["user_id"], image.file.read())


@router.get("/me", response_model=list[AttendanceResponse], summary="List my attendance")
def list_my_attendance(
    claims: dict = Depends(get_current_user),
    queries: AttendanceQueries = Depends(provide_attendance_queries),
):
    """Every attendance of the signed-in user. Returns `[]` when there is none."""
    return queries.by_user(claims["user_id"])


@router.get(
    "/me/current",
    response_model=AttendanceResponse,
    summary="Get my attendance for today",
    responses=error_responses(NoAttendanceTodayError),
)
def get_my_current_attendance(
    claims: dict = Depends(get_current_user),
    queries: AttendanceQueries = Depends(provide_attendance_queries),
):
    """Today's attendance of the signed-in user, open (`exit_time` is null) or closed."""
    return queries.current(claims["user_id"])


@router.get(
    "",
    response_model=list[AttendanceResponse],
    dependencies=ADMIN_ONLY,
    responses=ADMIN_RESPONSES,
    summary="Search attendance",
)
def search_attendance(
    criteria: AttendanceFilter = Depends(attendance_filter),
    queries: AttendanceQueries = Depends(provide_attendance_queries),
):
    """Admin only. Every filter is optional and they combine with AND; with no
    filters it returns all attendance. Returns `[]` when nothing matches.

    Example: `/api/attendance?user_id=...&from=2026-12-01&to=2026-12-31`."""
    return queries.search(criteria)


@router.get(
    "/report",
    dependencies=ADMIN_ONLY,
    summary="Download the attendance report (Excel)",
    response_class=StreamingResponse,
    responses={
        200: {
            "description": "The report as an .xlsx file.",
            "content": {XLSX_MEDIA_TYPE: {"schema": {"type": "string", "format": "binary"}}},
        },
        **ADMIN_RESPONSES,
        **error_responses(NoAttendanceForFiltersError),
    },
)
def download_report(
    criteria: AttendanceFilter = Depends(attendance_filter),
    report: AttendanceReport = Depends(provide_attendance_report),
):
    """Admin only. Same filters as `GET /api/attendance`, as an `attendance_report.xlsx`
    file with one row per attendance and the total hours."""
    return StreamingResponse(
        report.execute(criteria),
        media_type=XLSX_MEDIA_TYPE,
        headers={"Content-Disposition": "attachment; filename=attendance_report.xlsx"},
    )
