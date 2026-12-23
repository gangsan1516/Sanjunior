import base64
import binascii
import hmac
import re
import secrets
from datetime import datetime, timezone
from email.message import EmailMessage
from email.policy import SMTP
from email.utils import parseaddr
from html import unescape

from backend.spokes.workspace.team.adapter.inbound.api.v1.schema.team_mail_schema import (
    TeamMailDetail,
    TeamMailItem,
    TeamMailPage,
    TeamMailResult,
    TeamMailSend,
)
from backend.spokes.workspace.team.adapter.outbound.repository.google_mail_repository import GoogleMailRepository
from backend.spokes.workspace.team.use_cases.interactors.team_interactor import TeamInteractor
from backend.spokes.workspace.team.use_cases.ports.team_mail_repository_port import TeamMailRepositoryPort

HIDDEN_HTML = re.compile(r"<(style|script|head|title)\b.*?</\1\s*>|<!--.*?-->", re.IGNORECASE | re.DOTALL)
LINE_HTML = re.compile(r"<br\s*/?>|</(p|div|tr|li|h[1-6]|table)\s*>", re.IGNORECASE)


class TeamMailInteractor:
    """팀원이 본인의 Gmail만 읽고 보내게 합니다. 연결 토큰은 DB가 아니라 본인 브라우저의 쿠키에만 있습니다.

    쿠키 값은 "사용자 ID.값"이며, 지금 로그인한 사람의 ID와 다르면 쓰지 않습니다.
    그래서 관리자도 다른 팀원의 메일은 볼 수 없습니다.
    """

    def __init__(self, repository: TeamMailRepositoryPort | None = None, team: TeamInteractor | None = None):
        self.repository = repository or GoogleMailRepository()
        self.team = team or TeamInteractor()

    def start(self, access_token: str | None, redirect_uri: str) -> tuple[str, str]:
        """구글 연결 화면 주소와, 돌아왔을 때 확인할 쿠키 값을 돌려줍니다."""
        user = self.team.require_member(access_token)
        state = secrets.token_urlsafe(32)
        return self.repository.login_url(redirect_uri, state), f"{user.id}.{state}"

    def finish(self, code: str, state: str, state_cookie: str | None, redirect_uri: str) -> str:
        """구글에서 돌아온 요청이 내가 시작한 것인지 확인하고, 저장할 연결 쿠키 값을 돌려줍니다."""
        user_id, _, expected = (state_cookie or "").partition(".")
        if not user_id or not expected or not hmac.compare_digest(expected.encode(), state.encode()):
            raise PermissionError("메일 연결 요청을 확인할 수 없습니다.")
        return f"{user_id}.{self.repository.exchange_code(code, redirect_uri)}"

    def disconnect(self, access_token: str | None, mail_cookie: str | None) -> None:
        refresh_token = self._own_token(access_token, mail_cookie)
        if refresh_token:
            self.repository.revoke(refresh_token)

    def list_inbox(self, access_token: str | None, mail_cookie: str | None, page_token: str | None) -> TeamMailPage:
        """받은편지함을 최신순으로 한 페이지(10개)씩 돌려줍니다."""
        mail_token = self._mail_token(access_token, mail_cookie)
        if not mail_token:
            return TeamMailPage(connected=False, items=[], next_page_token=None)
        mails, next_page_token = self.repository.list_mails(mail_token, page_token)
        items = [
            TeamMailItem(
                mail_id=str(mail["id"]),
                from_name=self._sender(mail)[0],
                subject=self._header(mail, "subject") or "(제목 없음)",
                snippet=unescape(str(mail.get("snippet") or "")),
                received_at=self._received_at(mail),
                is_unread="UNREAD" in (mail.get("labelIds") or []),
            )
            for mail in mails
        ]
        return TeamMailPage(connected=True, items=items, next_page_token=next_page_token)

    def get_mail(self, access_token: str | None, mail_cookie: str | None, mail_id: str) -> TeamMailDetail:
        """메일 한 통의 본문을 글자로만 돌려줍니다."""
        mail_token = self._mail_token(access_token, mail_cookie)
        if not mail_token:
            raise PermissionError("메일 연결이 필요합니다.")
        mail = self.repository.get_mail(mail_token, mail_id)
        from_name, from_email = self._sender(mail)
        return TeamMailDetail(
            mail_id=str(mail["id"]),
            from_name=from_name,
            from_email=from_email,
            reply_email=parseaddr(self._header(mail, "reply-to"))[1] or from_email,
            subject=self._header(mail, "subject") or "(제목 없음)",
            received_at=self._received_at(mail),
            message=self._message(mail),
        )

    def send_mail(self, access_token: str | None, mail_cookie: str | None, request: TeamMailSend) -> TeamMailResult:
        """본인 Gmail 주소로 메일을 보냅니다. 답장이면 원래 대화에 이어서 보냅니다."""
        mail_token = self._mail_token(access_token, mail_cookie)
        if not mail_token:
            raise PermissionError("메일 연결이 필요합니다.")
        message = EmailMessage(policy=SMTP)
        message["To"] = request.to_email
        message["Subject"] = request.subject
        thread_id = None
        if request.reply_mail_id:
            original = self.repository.get_mail(mail_token, request.reply_mail_id)
            thread_id = original.get("threadId")
            original_id = " ".join(self._header(original, "message-id").split())
            if original_id:
                message["In-Reply-To"] = original_id
                message["References"] = " ".join([*self._header(original, "references").split(), original_id])
        message.set_content(request.message)
        raw = base64.urlsafe_b64encode(message.as_bytes()).decode()
        if not self.repository.send_mail(mail_token, raw, thread_id).get("id"):
            raise ConnectionError("구글이 메일 발송을 승인하지 않았습니다.")
        return TeamMailResult(sent=True)

    def _mail_token(self, access_token: str | None, mail_cookie: str | None) -> str | None:
        refresh_token = self._own_token(access_token, mail_cookie)
        return self.repository.refresh(refresh_token) if refresh_token else None

    def _own_token(self, access_token: str | None, mail_cookie: str | None) -> str | None:
        user = self.team.require_member(access_token)
        user_id, _, refresh_token = (mail_cookie or "").partition(".")
        return refresh_token if refresh_token and user_id == user.id else None

    @staticmethod
    def _header(mail: dict, name: str) -> str:
        headers = (mail.get("payload") or {}).get("headers") or []
        return next((str(item.get("value") or "") for item in headers if str(item.get("name")).lower() == name), "")

    @classmethod
    def _sender(cls, mail: dict) -> tuple[str, str]:
        name, address = parseaddr(cls._header(mail, "from"))
        return name or address or "(보낸 사람 없음)", address

    @staticmethod
    def _received_at(mail: dict) -> str:
        return datetime.fromtimestamp(int(mail.get("internalDate") or 0) / 1000, timezone.utc).isoformat()

    @classmethod
    def _message(cls, mail: dict) -> str:
        payload = mail.get("payload") or {}
        plain = cls._body(payload, "text/plain")
        if plain.strip():
            return plain.strip()
        html = LINE_HTML.sub("\n", HIDDEN_HTML.sub("", cls._body(payload, "text/html")))
        text = unescape(re.sub(r"<[^>]*>", "", html)).replace("\xa0", " ")
        lines = [re.sub(r"[ \t\r\f\v\u200b\u200c\u034f]+", " ", line).strip() for line in text.split("\n")]
        return re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip()

    @classmethod
    def _body(cls, part: dict, mime_type: str) -> str:
        """여러 조각으로 나뉜 메일에서 첨부파일이 아닌 첫 번째 본문을 찾습니다."""
        data = (part.get("body") or {}).get("data")
        if part.get("mimeType") == mime_type and data and not part.get("filename"):
            try:
                return base64.urlsafe_b64decode(data + "=" * (-len(data) % 4)).decode("utf-8", errors="replace")
            except (binascii.Error, ValueError):
                return ""
        return next((body for child in part.get("parts") or [] if (body := cls._body(child, mime_type))), "")
