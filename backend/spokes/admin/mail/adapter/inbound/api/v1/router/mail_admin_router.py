from fastapi import APIRouter, Cookie, Header, HTTPException, Query

from backend.spokes.admin.mail.adapter.inbound.api.v1.schema.mail_schema import (
    ComposeRequest,
    ContactList,
    InboxDetail,
    InboxPage,
    MailResult,
    SentDetail,
    SentPage,
)
from backend.spokes.admin.mail.use_cases.interactors.mail_interactor import MailInteractor

# 구글 로그인 토큰 쿠키는 /auth 경로에만 실리므로 관리자 메일 API도 /auth 아래에 둡니다.
router = APIRouter(prefix="/auth/mail")


def _token(authorization: str | None, access_token: str | None) -> str | None:
    scheme, _, bearer = (authorization or "").partition(" ")
    return bearer.strip() if scheme.lower() == "bearer" and bearer.strip() else access_token


def _admin_interactor(authorization: str | None, access_token: str | None) -> MailInteractor:
    token = _token(authorization, access_token)
    interactor = MailInteractor()
    try:
        interactor.require_admin(token)
    except PermissionError as error:
        raise HTTPException(status_code=403, detail=str(error))
    return interactor


def _raise_http(error: Exception) -> None:
    if isinstance(error, LookupError):
        raise HTTPException(status_code=404, detail=str(error))
    if isinstance(error, RuntimeError):
        raise HTTPException(status_code=500, detail=str(error))
    raise HTTPException(status_code=502, detail=str(error))


@router.get("/inbox", response_model=InboxPage)
def list_inbox(
    page: int = Query(default=1, ge=1, le=1000),
    since: str | None = Query(default=None, max_length=64),
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """메일 보내기로 들어온 문의 목록을 20개씩 돌려줍니다."""
    interactor = _admin_interactor(authorization, access_token)
    try:
        return interactor.list_inbox(page, since)
    except (LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.get("/inbox/{mail_id}", response_model=InboxDetail)
def get_inbox_mail(
    mail_id: str,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """문의 메일 한 통의 본문을 돌려줍니다."""
    interactor = _admin_interactor(authorization, access_token)
    try:
        return interactor.get_inbox_mail(mail_id)
    except (LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.get("/sent", response_model=SentPage)
def list_sent(
    page: int = Query(default=1, ge=1, le=1000),
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """관리자가 메일 쓰기로 보낸 메일 목록을 20개씩 돌려줍니다."""
    interactor = _admin_interactor(authorization, access_token)
    try:
        return interactor.list_sent(page)
    except (LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.get("/sent/{mail_id}", response_model=SentDetail)
def get_sent_mail(
    mail_id: str,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """보낸 메일 한 통의 본문을 돌려줍니다."""
    interactor = _admin_interactor(authorization, access_token)
    try:
        return interactor.get_sent_mail(mail_id)
    except (LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.get("/contacts", response_model=ContactList)
def list_contacts(
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """주소록: users 테이블에 등록된 회원 목록을 돌려줍니다."""
    interactor = _admin_interactor(authorization, access_token)
    try:
        return interactor.list_contacts(_token(authorization, access_token) or "")
    except (LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.post("/compose", response_model=MailResult)
def compose_mail(
    request: ComposeRequest,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """관리자가 쓴 메일을 발송합니다."""
    interactor = _admin_interactor(authorization, access_token)
    try:
        return interactor.compose(request)
    except (LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)
