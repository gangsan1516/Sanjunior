import json
import os
import urllib.error
import urllib.parse
import urllib.request

from backend.spokes.admin.mail.use_cases.ports.mail_repository_port import MailRepositoryPort

RESEND_URL = "https://api.resend.com/emails"
MAX_LIST_REQUESTS = 20


class ResendMailRepository(MailRepositoryPort):

    def __init__(self):
        pass

    def send(self, payload: dict) -> dict:
        return self._resend("POST", RESEND_URL, payload)

    def get(self, mail_id: str) -> dict:
        return self._resend("GET", f"{RESEND_URL}/{urllib.parse.quote(mail_id, safe='')}")

    def list_all(self) -> list[dict]:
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

    @staticmethod
    def _resend_message(error: urllib.error.HTTPError) -> str:
        try:
            body = json.loads(error.read().decode("utf-8"))
            message = body.get("message") if isinstance(body, dict) else None
        except (ValueError, UnicodeDecodeError):
            message = None
        detail = f" ({message})" if message else ""
        return f"메일을 발송하지 못했습니다.{detail}"
