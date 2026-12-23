from fastapi import APIRouter, Cookie, Header, HTTPException

from backend.shared.auth.model.auth_model import (
    LoginRequest,
    LoginResult,
    PasswordChangeRequest,
    PasswordChangeResult,
    SessionResult,
)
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


# 구글 로그인 토큰 쿠키는 /auth 경로에만 실리므로 /auth 아래에 둡니다.
@router.post("/auth/password", response_model=PasswordChangeResult)
def change_password(
    request: PasswordChangeRequest,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """로그인한 본인의 비밀번호를 바꿉니다."""
    try:
        return AuthService().change_password(authorization or f"Bearer {access_token or ''}", request)
    except (ValueError, PermissionError, RuntimeError, ConnectionError) as error:
        _raise_http(error)
