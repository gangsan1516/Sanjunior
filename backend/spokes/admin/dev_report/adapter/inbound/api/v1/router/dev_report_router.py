from fastapi import APIRouter, Cookie, Header, HTTPException

from backend.spokes.admin.dev_report.adapter.inbound.api.v1.schema.dev_report_schema import (
    DevReport,
    DevReportList,
    DevReportScheduleResult,
    DevReportSettings,
)
from backend.spokes.admin.dev_report.use_cases.interactors.dev_report_interactor import DevReportInteractor

# 구글 로그인 토큰 쿠키는 /auth 경로에만 실리므로 관리자 API도 /auth 아래에 둡니다.
router = APIRouter(prefix="/auth/dev-report")


def _token(authorization: str | None, access_token: str | None) -> str | None:
    scheme, _, bearer = (authorization or "").partition(" ")
    return bearer.strip() if scheme.lower() == "bearer" and bearer.strip() else access_token


def _raise_http(error: Exception) -> None:
    if isinstance(error, PermissionError):
        raise HTTPException(status_code=403, detail=str(error))
    if isinstance(error, RuntimeError):
        raise HTTPException(status_code=500, detail=str(error))
    raise HTTPException(status_code=502, detail=str(error))


@router.get("/settings", response_model=DevReportSettings)
def get_settings(authorization: str | None = Header(default=None), access_token: str | None = Cookie(default=None)):
    """보고할 저장소와 받는 주소를 돌려줍니다."""
    try:
        return DevReportInteractor().get_settings(_token(authorization, access_token))
    except (PermissionError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.post("/settings", response_model=DevReportSettings)
def update_settings(
    request: DevReportSettings,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """보고할 저장소와 받는 주소를 저장합니다."""
    try:
        return DevReportInteractor().update_settings(_token(authorization, access_token), request)
    except (PermissionError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.get("/reports", response_model=DevReportList)
def list_reports(authorization: str | None = Header(default=None), access_token: str | None = Cookie(default=None)):
    """최근 보고 30건을 돌려줍니다."""
    try:
        return DevReportInteractor().list_reports(_token(authorization, access_token))
    except (PermissionError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.post("/run", response_model=DevReport)
def run_now(authorization: str | None = Header(default=None), access_token: str | None = Cookie(default=None)):
    """지금 보고를 만들어 메일로 보내고 저장합니다."""
    try:
        return DevReportInteractor().run_now(_token(authorization, access_token))
    except (PermissionError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.post("/schedule", response_model=DevReportScheduleResult)
def run_schedule(x_cron_secret: str | None = Header(default=None, max_length=200)):
    """Supabase 예약이 매일 아침 7시에 부릅니다."""
    try:
        return DevReportInteractor().run_schedule(x_cron_secret)
    except (PermissionError, RuntimeError, ConnectionError) as error:
        _raise_http(error)
