from fastapi import APIRouter, Header, HTTPException

from backend.shared.auth.model.auth_model import LoginRequest, LoginResult, SessionResult
from backend.shared.auth.service.auth_service import AuthService

router = APIRouter()


def _raise_http(error: Exception) -> None:
    if isinstance(error, ValueError):
        raise HTTPException(status_code=400, detail=str(error))
    if isinstance(error, PermissionError):
        raise HTTPException(status_code=401, detail=str(error))
    if isinstance(error, RuntimeError):
        raise HTTPException(status_code=500, detail=str(error))
    raise HTTPException(status_code=502, detail=str(error))


@router.post("/login", response_model=LoginResult)
def login(request: LoginRequest):
    """이메일·비밀번호로 로그인합니다."""
    try:
        return AuthService().login(request)
    except (ValueError, PermissionError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.post("/session", response_model=SessionResult)
def verify_session(authorization: str | None = Header(default=None)):
    """로그인 토큰이 아직 유효한지 확인합니다."""
    try:
        return AuthService().verify_session(authorization)
    except (PermissionError, RuntimeError, ConnectionError) as error:
        _raise_http(error)
