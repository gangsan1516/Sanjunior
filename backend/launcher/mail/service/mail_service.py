import base64
import binascii
import json
import os
import urllib.error
import urllib.request

from launcher.mail.model.mail_model import MailRequest, MailResult

RESEND_URL = "https://api.resend.com/emails"
SENDER = "Sanjunior <noreply@sanjunior.com>"
RECIPIENT = "gang@sanjunior.com"
MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
ALLOWED_EXTENSIONS = (
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp",
    ".pdf", ".txt", ".doc", ".docx", ".hwp", ".hwpx",
)


class MailService:

    def __init__(self):
        pass

    def send(self, request: MailRequest) -> MailResult:
        """문의 메일을 Resend로 gang@sanjunior.com에 발송합니다."""
        api_key = os.getenv("RESEND_API_KEY", "").strip()
        if not api_key:
            raise RuntimeError("백엔드에 메일 발송 설정(RESEND_API_KEY)이 없습니다.")

        payload = {
            "from": SENDER,
            "to": [RECIPIENT],
            "reply_to": request.reply_email,
            "subject": f"[sanjunior 문의] {request.reply_email}",
            "text": f"회신 주소: {request.reply_email}\n\n{request.message}",
            "attachments": self._attachments(request),
        }
        http_request = urllib.request.Request(
            RESEND_URL,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
                "User-Agent": "sanjunior-backend",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(http_request, timeout=15) as response:
                result = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            raise ConnectionError(self._resend_message(error)) from error
        except urllib.error.URLError as error:
            raise ConnectionError("메일 서버에 연결할 수 없습니다.") from error

        mail_id = result.get("id") if isinstance(result, dict) else None
        if not mail_id:
            raise ConnectionError("메일 서버가 발송을 승인하지 않았습니다.")
        return MailResult(sent=True, mail_id=mail_id)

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
