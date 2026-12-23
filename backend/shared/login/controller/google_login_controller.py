from fastapi import APIRouter, Cookie, Header, HTTPException, Request, Response
from fastapi.responses import RedirectResponse

from backend.shared.login.model.google_login_model import LoginSession
from backend.shared.login.service.google_login_service import GoogleLoginService
from backend.spokes.workspace.team.use_cases.interactors.team_interactor import TeamInteractor

router = APIRouter(prefix="/auth")

VERIFIER_COOKIE = "google_code_verifier"
TOKEN_COOKIE = "access_token"


def _cookie_options(request: Request, path: str) -> dict:
    # 자바스크립트가 읽을 수 없고(httponly), 다른 사이트의 요청에는 실리지 않는(lax) 쿠키입니다.
    return {
        "path": path,
        "httponly": True,
        "samesite": "lax",
        "secure": request.url.hostname != "localhost",
    }


def _landing_path(access_token: str, admin: bool) -> str:
    """로그인한 뒤 보여 줄 화면입니다. 관리자는 관리자 화면, 팀원은 작업실, 그 외에는 홈입니다."""
    if admin:
        return "/admin"
    try:
        return "/workspace" if TeamInteractor().get_membership(access_token).is_member else ""
    except (LookupError, RuntimeError, ConnectionError):
        return ""  # 팀원인지 확인하지 못해도 로그인은 성공이므로 홈으로 보냅니다.


def _leave_workspace(access_token: str) -> None:
    """작업실에서 캐릭터를 없앱니다. 로그인이 이미 만료됐거나 팀원이 아니면 할 일이 없습니다."""
    try:
        TeamInteractor().leave(access_token)
    except (HTTPException, PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        print(f"[LOGOUT] 작업실 캐릭터를 없애지 못했습니다: {error}", flush=True)  # 로그아웃은 계속합니다.


@router.get("/google/login")
def google_login(request: Request):
    """구글 로그인 화면으로 보냅니다."""
    service = GoogleLoginService()
    backend_url, _ = service.get_site(request.url.hostname)
    login_url, code_verifier = service.start(backend_url)
    response = RedirectResponse(login_url, status_code=302)
    response.set_cookie(
        VERIFIER_COOKIE, code_verifier, max_age=600, **_cookie_options(request, "/auth/google")
    )
    return response


@router.get("/google/callback")
def google_callback(
    request: Request,
    code: str | None = None,
    error: str | None = None,
    google_code_verifier: str | None = Cookie(default=None),
):
    """구글 로그인 결과를 확인하고 프론트엔드로 돌려보냅니다. 실패하면 로그인 화면에 이유를 전달합니다."""
    service = GoogleLoginService()
    _, frontend_url = service.get_site(request.url.hostname)
    if error == "access_denied":
        response = RedirectResponse(f"{frontend_url}/login?error=google_cancelled", status_code=302)
    elif error or not code or not google_code_verifier:
        response = RedirectResponse(f"{frontend_url}/login?error=google_failed", status_code=302)
    else:
        try:
            access_token, expires_in, admin = service.exchange_code(code, google_code_verifier)
            response = RedirectResponse(f"{frontend_url}{_landing_path(access_token, admin)}", status_code=302)
            response.set_cookie(
                TOKEN_COOKIE, access_token, max_age=expires_in, **_cookie_options(request, "/auth")
            )
        except HTTPException:
            response = RedirectResponse(f"{frontend_url}/login?error=google_failed", status_code=302)
    response.delete_cookie(VERIFIER_COOKIE, **_cookie_options(request, "/auth/google"))
    return response


@router.get("/session", response_model=LoginSession)
def get_session(access_token: str | None = Cookie(default=None)):
    """쿠키에 저장된 구글 로그인 상태를 확인합니다."""
    return GoogleLoginService().get_session(access_token)


@router.post("/logout", response_model=LoginSession)
def logout(
    request: Request,
    response: Response,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """작업실 캐릭터를 없애고, 구글 로그인을 끝내고 쿠키를 지웁니다."""
    bearer = (authorization or "").removeprefix("Bearer ").strip()
    for token in {bearer, access_token or ""} - {""}:
        _leave_workspace(token)
    GoogleLoginService().logout(access_token)
    response.delete_cookie(TOKEN_COOKIE, **_cookie_options(request, "/auth"))
    return LoginSession(approved=False, user=None)
