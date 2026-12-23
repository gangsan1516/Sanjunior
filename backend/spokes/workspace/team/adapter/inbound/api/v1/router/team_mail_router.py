from fastapi import APIRouter, Cookie, Header, HTTPException, Query, Request, Response
from fastapi.responses import RedirectResponse

from backend.shared.login.service.google_login_service import GoogleLoginService
from backend.spokes.workspace.team.adapter.inbound.api.v1.router.team_router import _raise_http, _token
from backend.spokes.workspace.team.adapter.inbound.api.v1.schema.team_mail_schema import (
    TeamMailConnection,
    TeamMailDetail,
    TeamMailLogin,
    TeamMailPage,
    TeamMailResult,
    TeamMailSend,
)
from backend.spokes.workspace.team.use_cases.interactors.team_mail_interactor import TeamMailInteractor

MAIL_PATH = "/auth/team/mail"
STATE_COOKIE = "team_mail_state"
MAIL_COOKIE = "team_mail_token"
MAIL_COOKIE_SECONDS = 60 * 60 * 24 * 30

router = APIRouter(prefix=MAIL_PATH)


def _cookie_options(request: Request) -> dict:
    # 자바스크립트가 읽을 수 없고(httponly), 다른 사이트의 요청에는 실리지 않는(lax) 쿠키입니다.
    return {
        "path": MAIL_PATH,
        "httponly": True,
        "samesite": "lax",
        "secure": request.url.hostname != "localhost",
    }


def _site(request: Request) -> tuple[str, str]:
    """(구글에서 돌아올 주소, 작업실 주소)를 돌려줍니다."""
    backend_url, frontend_url = GoogleLoginService().get_site(request.url.hostname)
    return f"{backend_url}{MAIL_PATH}/callback", f"{frontend_url}/workspace"


@router.post("/connect", response_model=TeamMailLogin)
def connect(
    request: Request,
    response: Response,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """본인의 Gmail을 연결하는 구글 화면 주소를 돌려줍니다."""
    redirect_uri, _ = _site(request)
    try:
        login_url, state_cookie = TeamMailInteractor().start(_token(authorization, access_token), redirect_uri)
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)
    response.set_cookie(STATE_COOKIE, state_cookie, max_age=600, **_cookie_options(request))
    return TeamMailLogin(login_url=login_url)


@router.get("/callback")
def callback(
    request: Request,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    team_mail_state: str | None = Cookie(default=None),
):
    """구글 연결 결과를 확인하고 작업실로 돌려보냅니다."""
    redirect_uri, workspace_url = _site(request)
    result, mail_cookie = "failed", None
    if error == "access_denied":
        result = "cancelled"
    elif code and state and not error:
        try:
            mail_cookie = TeamMailInteractor().finish(code, state, team_mail_state, redirect_uri)
            result = "connected"
        except (PermissionError, RuntimeError, ConnectionError):
            pass
    response = RedirectResponse(f"{workspace_url}?mail={result}", status_code=302)
    if mail_cookie:
        response.set_cookie(MAIL_COOKIE, mail_cookie, max_age=MAIL_COOKIE_SECONDS, **_cookie_options(request))
    response.delete_cookie(STATE_COOKIE, **_cookie_options(request))
    return response


@router.post("/disconnect", response_model=TeamMailConnection)
def disconnect(
    request: Request,
    response: Response,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
    team_mail_token: str | None = Cookie(default=None),
):
    """Gmail 연결을 끊습니다."""
    try:
        TeamMailInteractor().disconnect(_token(authorization, access_token), team_mail_token)
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)
    response.delete_cookie(MAIL_COOKIE, **_cookie_options(request))
    return TeamMailConnection(connected=False)


@router.post("/send", response_model=TeamMailResult)
def send_mail(
    request: TeamMailSend,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
    team_mail_token: str | None = Cookie(default=None),
):
    """본인 Gmail로 메일을 보내거나 답장합니다."""
    try:
        return TeamMailInteractor().send_mail(_token(authorization, access_token), team_mail_token, request)
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.get("/inbox", response_model=TeamMailPage)
def list_inbox(
    response: Response,
    page_token: str | None = Query(default=None, max_length=200),
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
    team_mail_token: str | None = Cookie(default=None),
):
    """본인 받은편지함을 10개씩 돌려줍니다."""
    response.headers["Cache-Control"] = "no-store"
    try:
        return TeamMailInteractor().list_inbox(_token(authorization, access_token), team_mail_token, page_token)
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.get("/inbox/{mail_id}", response_model=TeamMailDetail)
def get_mail(
    mail_id: str,
    response: Response,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
    team_mail_token: str | None = Cookie(default=None),
):
    """본인 메일 한 통의 본문을 돌려줍니다."""
    if not mail_id.isalnum():
        raise HTTPException(status_code=404, detail="메일을 찾을 수 없습니다.")
    response.headers["Cache-Control"] = "no-store"
    try:
        return TeamMailInteractor().get_mail(_token(authorization, access_token), team_mail_token, mail_id)
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)
