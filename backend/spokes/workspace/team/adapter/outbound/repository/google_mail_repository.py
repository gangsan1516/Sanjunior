import json
import os
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from backend.spokes.workspace.team.use_cases.ports.team_mail_repository_port import TeamMailRepositoryPort

LOGIN_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"
REVOKE_URL = "https://oauth2.googleapis.com/revoke"
MESSAGES_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages"
# 메일을 읽고 보낼 수 있는 권한입니다. 지우거나 읽음 표시를 바꿀 수는 없습니다.
SCOPES = ("https://www.googleapis.com/auth/gmail.readonly", "https://www.googleapis.com/auth/gmail.send")
PAGE_SIZE = 10


class GoogleMailRepository(TeamMailRepositoryPort):

    def __init__(self):
        pass

    def login_url(self, redirect_uri: str, state: str) -> str:
        client_id, _ = self._config()
        return f"{LOGIN_URL}?" + urllib.parse.urlencode({
            "client_id": client_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": " ".join(SCOPES),
            "state": state,
            "access_type": "offline",
            "prompt": "consent select_account",
        })

    def exchange_code(self, code: str, redirect_uri: str) -> str:
        result = self._token({"grant_type": "authorization_code", "code": code, "redirect_uri": redirect_uri})
        refresh_token = result.get("refresh_token")
        if not refresh_token or not set(SCOPES) <= set(str(result.get("scope", "")).split()):
            raise PermissionError("구글에서 메일 읽기와 보내기 권한을 받지 못했습니다.")
        return str(refresh_token)

    def refresh(self, refresh_token: str) -> str | None:
        try:
            return self._token({"grant_type": "refresh_token", "refresh_token": refresh_token}).get("access_token")
        except PermissionError:
            return None

    def revoke(self, refresh_token: str) -> None:
        try:
            self._send(REVOKE_URL, data={"token": refresh_token})
        except urllib.error.HTTPError as error:
            # 400은 이미 끊긴 연결이므로 끊은 것과 같습니다.
            if error.code != 400:
                raise ConnectionError("구글 메일 연결을 끊지 못했습니다.") from error

    def list_mails(self, access_token: str, page_token: str | None) -> tuple[list[dict], str | None]:
        params = {"labelIds": "INBOX", "maxResults": PAGE_SIZE}
        if page_token:
            params["pageToken"] = page_token
        result = self._gmail(f"{MESSAGES_URL}?{urllib.parse.urlencode(params)}", access_token)
        query = "format=metadata&metadataHeaders=From&metadataHeaders=Subject"
        urls = [f"{MESSAGES_URL}/{item['id']}?{query}" for item in result.get("messages") or []]
        with ThreadPoolExecutor(max_workers=5) as executor:
            mails = list(executor.map(lambda url: self._gmail(url, access_token), urls))
        return mails, result.get("nextPageToken")

    def get_mail(self, access_token: str, mail_id: str) -> dict:
        return self._gmail(f"{MESSAGES_URL}/{urllib.parse.quote(mail_id, safe='')}?format=full", access_token)

    def send_mail(self, access_token: str, raw: str, thread_id: str | None) -> dict:
        body = {"raw": raw, "threadId": thread_id} if thread_id else {"raw": raw}
        return self._gmail(f"{MESSAGES_URL}/send", access_token, body)

    def _gmail(self, url: str, access_token: str, body: dict | None = None) -> dict:
        headers = {"Authorization": f"Bearer {access_token}"}
        try:
            if body is None:
                return self._send(url, headers=headers)
            return self._send(url, json.dumps(body).encode("utf-8"), {**headers, "Content-Type": "application/json"})
        except urllib.error.HTTPError as error:
            if body is not None and error.code == 400:
                raise ConnectionError("구글이 메일을 받아들이지 않았습니다. 받는 사람 주소를 확인해 주세요.") from error
            if error.code in (400, 404):
                raise LookupError("메일을 찾을 수 없습니다.") from error
            if error.code == 403:
                raise ConnectionError("Gmail을 쓸 수 없습니다. 연결을 끊고 다시 연결하거나, 구글 콘솔에서 Gmail API를 켰는지 확인해 주세요.") from error
            raise ConnectionError(f"Gmail 요청을 처리하지 못했습니다. ({error.code})") from error

    def _token(self, values: dict) -> dict:
        client_id, client_secret = self._config()
        try:
            return self._send(TOKEN_URL, data={**values, "client_id": client_id, "client_secret": client_secret})
        except urllib.error.HTTPError as error:
            try:
                reason = json.loads(error.read().decode("utf-8")).get("error")
            except (ValueError, AttributeError):
                reason = None
            if reason == "invalid_grant":
                raise PermissionError("구글 메일 연결이 만료됐습니다.") from error
            raise ConnectionError(f"구글 메일 연결을 확인하지 못했습니다. ({error.code})") from error

    @staticmethod
    def _config() -> tuple[str, str]:
        client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
        client_secret = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
        if not client_id or not client_secret:
            raise RuntimeError("백엔드에 구글 설정(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET)이 없습니다.")
        return client_id, client_secret

    @staticmethod
    def _send(url: str, data: dict | bytes | None = None, headers: dict | None = None) -> dict:
        body = urllib.parse.urlencode(data).encode("utf-8") if isinstance(data, dict) else data
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=body, headers=headers or {}), timeout=10) as response:
                content = response.read()
        except urllib.error.HTTPError:
            raise
        except (urllib.error.URLError, TimeoutError) as error:
            raise ConnectionError("구글 서버에 연결할 수 없습니다.") from error
        result = json.loads(content.decode("utf-8")) if content else {}
        return result if isinstance(result, dict) else {}
