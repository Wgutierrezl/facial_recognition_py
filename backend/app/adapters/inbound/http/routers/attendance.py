"""Attendance router: check-in/out with face verification, queries and Excel report."""

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import StreamingResponse

from app.adapters.inbound.http.dependencies import get_current_user, require_roles, use_case
from app.adapters.inbound.http.errors import nested, wrapped_bad_request, wrapped_internal_error
from app.adapters.inbound.http.schemas import AttendanceFilterRequest, AttendanceResponse
from app.application.dto import AttendanceFilter
from app.application.use_cases.attendance import (
    AttendanceQueries,
    AttendanceReport,
    RegisterEntrance,
    RegisterExit,
)
from app.domain.errors import BusinessRuleViolationError, NoAttendanceForFiltersError

XLSX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

provide_register_entrance = use_case("register_entrance")
provide_register_exit = use_case("register_exit")
provide_attendance_queries = use_case("attendance_queries")
provide_attendance_report = use_case("attendance_report")

router = APIRouter(
    prefix="/attendance", tags=["Attendance"], dependencies=[Depends(get_current_user)]
)


def _bad_request(error: Exception) -> HTTPException:
    return HTTPException(status.HTTP_400_BAD_REQUEST, str(error))


@router.post("/registerEntrance", response_model=AttendanceResponse)
def register_entrance(
    place_id: int = Form(...),
    image: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    entrance: RegisterEntrance = Depends(provide_register_entrance),
):
    try:
        return entrance.execute(current_user["user_id"], place_id, image.file.read())
    except BusinessRuleViolationError as error:
        raise _bad_request(error) from error
    except Exception as error:
        raise wrapped_internal_error(error) from error


@router.post("/registerExit", response_model=AttendanceResponse)
def register_exit(
    image: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    exit_: RegisterExit = Depends(provide_register_exit),
):
    try:
        return exit_.execute(current_user["user_id"], image.file.read())
    except BusinessRuleViolationError as error:
        raise _bad_request(error) from error
    except Exception as error:
        raise wrapped_internal_error(error) from error


def _non_empty(fetch, empty_detail: str):
    try:
        result = fetch()
    except Exception as error:
        raise wrapped_internal_error(error) from error
    if not result:
        raise wrapped_internal_error(nested(404, empty_detail))
    return result


@router.get("/getMyAttendance", response_model=list[AttendanceResponse])
def get_my_attendance(
    current_user: dict = Depends(get_current_user),
    queries: AttendanceQueries = Depends(provide_attendance_queries),
):
    return _non_empty(
        lambda: queries.by_user(current_user["user_id"]), "you dont have attendance"
    )


@router.get("/getAttendanceByUserId/{user_id}", response_model=list[AttendanceResponse])
def get_attendance_by_user_id(
    user_id: str,
    current_user: dict = Depends(get_current_user),
    role: dict = Depends(require_roles("admin")),
    queries: AttendanceQueries = Depends(provide_attendance_queries),
):
    return _non_empty(lambda: queries.by_user(user_id), "the users doesnt have attendance")


@router.get("/getAllAttendance", response_model=list[AttendanceResponse])
def get_all_attendances(
    current_user: dict = Depends(get_current_user),
    role: dict = Depends(require_roles("admin")),
    queries: AttendanceQueries = Depends(provide_attendance_queries),
):
    return _non_empty(queries.all, "there`s no attendances")


@router.get("/getActualAttendance", response_model=AttendanceResponse)
def get_actual_attendance(
    current_user: dict = Depends(get_current_user),
    queries: AttendanceQueries = Depends(provide_attendance_queries),
):
    try:
        attendance = queries.current(current_user["user_id"])
    except Exception as error:
        raise wrapped_bad_request(error) from error
    if attendance is None:
        raise wrapped_bad_request(nested(404, "you dont have check the entrance"))
    return attendance


@router.post("/createReportAttendance")
def get_report_excel_attendance(
    data: AttendanceFilterRequest,
    current_user: dict = Depends(get_current_user),
    role: dict = Depends(require_roles("admin")),
    report: AttendanceReport = Depends(provide_attendance_report),
):
    try:
        excel_file = report.execute(AttendanceFilter(**data.model_dump()))
    except NoAttendanceForFiltersError as error:
        raise wrapped_bad_request(nested(404, str(error))) from error
    except Exception as error:
        raise wrapped_bad_request(error) from error

    return StreamingResponse(
        excel_file,
        media_type=XLSX_MEDIA_TYPE,
        headers={"Content-Disposition": "attachment; filename=attendance_report.xlsx"},
    )
