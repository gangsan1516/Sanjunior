import base64
import binascii
import hashlib
import hmac
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request

from backend.spokes.launcher.login.service.google_login_service import GoogleLoginService
from backend.spokes.launcher.mail.model.mail_model import (
    ComposeRequest,
    InboxDetail,
    InboxItem,
    InboxPage,
    MailRequest,
    MailResult,
    SentDetail,
    SentItem,
    SentPage,
    WebhookResult,
)

RESEND_URL = "https://api.resend.com/emails"
SENDER = "Sanjunior <noreply@sanjunior.com>"
RECIPIENT = "gang@sanjunior.com"
MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
WEBHOOK_TOLERANCE_SECONDS = 300
INQUIRY_PREFIX = "[sanjunior 문의]"
INBOX_PAGE_SIZE = 20
MAX_LIST_REQUESTS = 20
ALLOWED_EXTENSIONS = (
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp",
    ".pdf", ".txt", ".doc", ".docx", ".hwp", ".hwpx",
)


class MailService:

    def __init__(self):
        pass

    def send(self, request: MailRequest) -> MailResult:
        """문의 메일을 Resend로 gang@sanjunior.com에 발송합니다."""
        payload = {
            "from": SENDER,
            "to": [RECIPIENT],
            "reply_to": request.reply_email,
            "subject": f"{INQUIRY_PREFIX} {request.reply_email}",
            "text": f"회신 주소: {request.reply_email}\n\n{request.message}",
            "attachments": self._attachments(request),
        }
        return self._deliver(payload)

    def require_admin(self, access_token: str | None) -> None:
        """로그인 토큰이 관리자 것인지 확인합니다."""
        session = GoogleLoginService().get_session(access_token)
        if not session.approved or not session.user:
            raise PermissionError("로그인이 필요합니다.")
        if not session.user.is_admin:
            raise PermissionError("관리자만 메일을 볼 수 있습니다.")

    def list_inbox(self, page: int, since: str | None = None) -> InboxPage:
        """메일 보내기로 들어온 문의를 최신순으로 한 페이지(20개)씩 돌려줍니다.
        since(마지막으로 확인한 메일의 created_at)보다 나중에 온 문의 수를 new_count로 셉니다."""
        inquiries = [item for item in self._list_all() if self._is_inquiry(item)]
        total = len(inquiries)
        new_count = (
            sum(1 for item in inquiries if str(item.get("created_at", "")) > since)
            if since
            else total
        )
        start = (page - 1) * INBOX_PAGE_SIZE
        items = [
            InboxItem(
                mail_id=str(item["id"]),
                reply_email=self._reply_email(item),
                subject=str(item.get("subject", "")),
                created_at=str(item.get("created_at", "")),
                status=str(item.get("last_event") or ""),
            )
            for item in inquiries[start:start + INBOX_PAGE_SIZE]
        ]
        return InboxPage(total=total, new_count=new_count, page=page, page_size=INBOX_PAGE_SIZE, items=items)

    def get_inbox_mail(self, mail_id: str) -> InboxDetail:
        """문의 메일 한 통의 본문을 돌려줍니다."""
        item = self._resend("GET", f"{RESEND_URL}/{urllib.parse.quote(mail_id, safe='')}")
        if not isinstance(item, dict) or not self._is_inquiry(item):
            raise LookupError("문의 메일을 찾을 수 없습니다.")
        return InboxDetail(
            mail_id=str(item["id"]),
            reply_email=self._reply_email(item),
            subject=str(item.get("subject", "")),
            created_at=str(item.get("created_at", "")),
            message=str(item.get("text") or ""),
        )

    def list_sent(self, page: int) -> SentPage:
        """관리자가 메일 쓰기로 보낸 메일을 최신순으로 한 페이지(20개)씩 돌려줍니다."""
        sent = [item for item in self._list_all() if self._is_sent(item)]
        start = (page - 1) * INBOX_PAGE_SIZE
        items = [
            SentItem(
                mail_id=str(item["id"]),
                to_email=self._to_email(item),
                subject=str(item.get("subject", "")),
                created_at=str(item.get("created_at", "")),
                status=str(item.get("last_event") or ""),
            )
            for item in sent[start:start + INBOX_PAGE_SIZE]
        ]
        return SentPage(total=len(sent), page=page, page_size=INBOX_PAGE_SIZE, items=items)

    def get_sent_mail(self, mail_id: str) -> SentDetail:
        """보낸 메일 한 통의 본문을 돌려줍니다."""
        item = self._resend("GET", f"{RESEND_URL}/{urllib.parse.quote(mail_id, safe='')}")
        if not isinstance(item, dict) or not self._is_sent(item):
            raise LookupError("보낸 메일을 찾을 수 없습니다.")
        return SentDetail(
            mail_id=str(item["id"]),
            to_email=self._to_email(item),
            subject=str(item.get("subject", "")),
            created_at=str(item.get("created_at", "")),
            message=str(item.get("text") or ""),
        )

    def compose(self, request: ComposeRequest) -> MailResult:
        """관리자가 쓴 메일을 발송합니다. 회신은 gang@sanjunior.com으로 받습니다."""
        return self._deliver({
            "from": SENDER,
            "to": [request.to_email],
            "reply_to": RECIPIENT,
            "subject": request.subject,
            "text": request.message,
        })

    def _deliver(self, payload: dict) -> MailResult:
        result = self._resend("POST", RESEND_URL, payload)
        mail_id = result.get("id") if isinstance(result, dict) else None
        if not mail_id:
            raise ConnectionError("메일 서버가 발송을 승인하지 않았습니다.")
        return MailResult(sent=True, mail_id=mail_id)

    def _resend(self, method: str, url: str, payload: dict | None = None) -> dict:
        api_key = os.getenv("RESEND_API_KEY", "").strip()
        if not api_key:
            raise RuntimeError("백엔드에 메일 발송 설정(RESEND_API_KEY)이 없습니다.")
        http_request = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8") if payload is not None else None,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
                "User-Agent": "sanjunior-backend",
            },
            method=method,
        )
        try:
            with urllib.request.urlopen(http_request, timeout=15) as response:
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            if error.code == 404:
                raise LookupError("문의 메일을 찾을 수 없습니다.") from error
            raise ConnectionError(self._resend_message(error)) from error
        except urllib.error.URLError as error:
            raise ConnectionError("메일 서버에 연결할 수 없습니다.") from error

    def _list_all(self) -> list[dict]:
        """Resend 발송 기록을 100개씩 끝까지(최대 요청 수까지) 읽어 최신순으로 돌려줍니다."""
        mails = []
        after = ""
        for _ in range(MAX_LIST_REQUESTS):
            query = "?limit=100" + (f"&after={after}" if after else "")
            result = self._resend("GET", f"{RESEND_URL}{query}")
            data = result.get("data") if isinstance(result, dict) else None
            if not isinstance(data, list):
                raise ConnectionError("메일 목록을 읽을 수 없습니다.")
            mails.extend(item for item in data if isinstance(item, dict))
            if not result.get("has_more") or not data:
                break
            after = str(data[-1].get("id", ""))
        return mails

    @classmethod
    def _is_sent(cls, item: object) -> bool:
        # 관리자가 메일 쓰기로 보낸 메일은 회신 주소가 gang@sanjunior.com입니다.
        if not isinstance(item, dict) or cls._is_inquiry(item):
            return False
        return cls._reply_email(item) == RECIPIENT

    @staticmethod
    def _to_email(item: dict) -> str:
        to = item.get("to") or []
        if isinstance(to, list):
            return ", ".join(str(address) for address in to)
        return str(to)

    @staticmethod
    def _is_inquiry(item: object) -> bool:
        if not isinstance(item, dict):
            return False
        recipients = item.get("to") or []
        return RECIPIENT in recipients and str(item.get("subject", "")).startswith(INQUIRY_PREFIX)

    @staticmethod
    def _reply_email(item: dict) -> str:
        reply_to = item.get("reply_to") or []
        if isinstance(reply_to, list) and reply_to:
            return str(reply_to[0])
        return str(reply_to) if isinstance(reply_to, str) else ""

    def receive_webhook(self, headers: dict[str, str], body: bytes) -> WebhookResult:
        """Resend 웹훅의 서명을 확인하고 이벤트를 기록합니다."""
        secret = os.getenv("RESEND_WEBHOOK_SECRET", "").strip()
        if not secret.startswith("whsec_"):
            raise RuntimeError("백엔드에 웹훅 설정(RESEND_WEBHOOK_SECRET)이 없습니다.")

        message_id = headers.get("svix-id", "")
        timestamp = headers.get("svix-timestamp", "")
        signatures = headers.get("svix-signature", "")
        if not message_id or not timestamp.isdigit() or not signatures:
            raise PermissionError("웹훅 서명 헤더가 없습니다.")
        if abs(time.time() - int(timestamp)) > WEBHOOK_TOLERANCE_SECONDS:
            raise PermissionError("웹훅 요청 시간이 유효하지 않습니다.")

        key = base64.b64decode(secret.removeprefix("whsec_"))
        signed = f"{message_id}.{timestamp}.".encode("utf-8") + body
        expected = base64.b64encode(hmac.new(key, signed, hashlib.sha256).digest()).decode()
        received = [item.split(",", 1)[-1] for item in signatures.split()]
        if not any(hmac.compare_digest(expected, item) for item in received):
            raise PermissionError("웹훅 서명이 올바르지 않습니다.")

        try:
            event = json.loads(body.decode("utf-8"))
        except (ValueError, UnicodeDecodeError) as error:
            raise ValueError("웹훅 본문을 읽을 수 없습니다.") from error
        event_type = str(event.get("type", "")) if isinstance(event, dict) else ""
        data = event.get("data") if isinstance(event, dict) else None
        email_id = data.get("email_id", "") if isinstance(data, dict) else ""
        print(f"[RESEND WEBHOOK] type={event_type}, email_id={email_id}", flush=True)
        return WebhookResult(received=True, event_type=event_type)

    @staticmethod
    def _attachments(request: MailRequest) -> list[dict[str, str]]:
        total_bytes = 0
        attachments = []
        for attachment in request.attachments:
            if not attachment.file_name.lower().endswith(ALLOWED_EXTENSIONS):
                raise ValueError(f"{attachment.file_name}: 첨부할 수 없는 파일 형식입니다.")
            try:
                content = base64.b64decode(attachment.content_base64, validate=True)
            except binascii.Error as error:
                raise ValueError(f"{attachment.file_name}: 첨부파일을 읽을 수 없습니다.") from error
            total_bytes += len(content)
            if total_bytes > MAX_ATTACHMENT_BYTES:
                raise ValueError("첨부파일은 합계 10MB까지 보낼 수 있습니다.")
            attachments.append({
                "filename": attachment.file_name,
                "content": attachment.content_base64,
            })
        return attachments

    @staticmethod
    def _resend_message(error: urllib.error.HTTPError) -> str:
        try:
            body = json.loads(error.read().decode("utf-8"))
            message = body.get("message") if isinstance(body, dict) else None
        except (ValueError, UnicodeDecodeError):
            message = None
        detail = f" ({message})" if message else ""
        return f"메일을 발송하지 못했습니다.{detail}"
