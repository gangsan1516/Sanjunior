from fastapi import APIRouter, Cookie, HTTPException, Request, Response
from fastapi.responses import RedirectResponse

from backend.spokes.launcher.login.model.google_login_model import LoginSession
from backend.spokes.launcher.login.service.google_login_service import GoogleLoginService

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
            response = RedirectResponse(
                f"{frontend_url}/admin" if admin else frontend_url, status_code=302
            )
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
def logout(request: Request, response: Response, access_token: str | None = Cookie(default=None)):
    """구글 로그인을 끝내고 쿠키를 지웁니다."""
    GoogleLoginService().logout(access_token)
    response.delete_cookie(TOKEN_COOKIE, **_cookie_options(request, "/auth"))
    return LoginSession(approved=False, user=None)
