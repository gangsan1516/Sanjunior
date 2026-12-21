import base64
import hashlib
import json
import os
import secrets
import urllib.error
import urllib.parse
import urllib.request

from fastapi import HTTPException

from backend.spokes.launcher.login.model.google_login_model import LoginSession, LoginUser
from backend.spokes.launcher.login.service.admin_service import is_admin

# 백엔드 호스트별 (백엔드 주소, 로그인 후 돌아갈 프론트엔드 주소)입니다.
# 백엔드 주소는 Supabase의 Redirect URLs에 등록한 주소와 같아야 합니다.
SITES = {
    "localhost": ("http://localhost:8080", "http://localhost:3000"),
    "api.sanjunior.com": ("https://api.sanjunior.com", "https://www.sanjunior.com"),
}


class GoogleLoginService:
    """Supabase Auth로 구글 로그인을 처리합니다."""

    def get_site(self, host: str | None) -> tuple[str, str]:
        if host not in SITES:
            raise HTTPException(status_code=400, detail="구글 로그인을 지원하지 않는 주소입니다.")
        return SITES[host]

    def start(self, backend_url: str) -> tuple[str, str]:
        """구글 로그인 화면 주소와, 콜백에서 본인 확인에 쓸 일회용 값(code verifier)을 반환합니다."""
        supabase_url, _ = self._config()
        code_verifier = secrets.token_urlsafe(48)
        digest = hashlib.sha256(code_verifier.encode()).digest()
        params = urllib.parse.urlencode({
            "provider": "google",
            "redirect_to": f"{backend_url}/auth/google/callback",
            "code_challenge": base64.urlsafe_b64encode(digest).rstrip(b"=").decode(),
            "code_challenge_method": "s256",
        })
        return f"{supabase_url}/auth/v1/authorize?{params}", code_verifier

    def exchange_code(self, code: str, code_verifier: str) -> tuple[str, int, bool]:
        """콜백으로 받은 일회용 코드를 (로그인 토큰, 유효 시간(초), 관리자 여부)로 바꿉니다."""
        result = self._request(
            "POST",
            "/token?grant_type=pkce",
            body={"auth_code": code, "code_verifier": code_verifier},
        )
        if not result.get("access_token") or not result.get("user"):
            raise HTTPException(status_code=401, detail="Supabase 로그인 승인을 받지 못했습니다.")
        return (
            result["access_token"],
            int(result["expires_in"]),
            is_admin(result["user"].get("email")),
        )

    def get_session(self, access_token: str | None) -> LoginSession:
        if not access_token:
            return LoginSession(approved=False, user=None)
        user = self._request("GET", "/user", access_token=access_token)
        if not user.get("id"):
            raise HTTPException(status_code=401, detail="로그인 상태가 유효하지 않습니다.")
        name = (user.get("user_metadata") or {}).get("full_name")
        return LoginSession(
            approved=True,
            user=LoginUser(
                id=user["id"],
                email=user.get("email"),
                name=name,
                is_admin=is_admin(user.get("email")),
            ),
        )

    def logout(self, access_token: str | None) -> None:
        if not access_token:
            return
        try:
            self._request("POST", "/logout?scope=local", access_token=access_token)
        except HTTPException as error:
            # 401은 이미 만료된 로그인이므로 로그아웃된 것과 같습니다.
            if error.status_code != 401:
                raise

    @staticmethod
    def _config() -> tuple[str, str]:
        supabase_url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
        supabase_key = (os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY") or "").strip()
        if not supabase_url or not supabase_key:
            raise HTTPException(
                status_code=500,
                detail="백엔드에 Supabase 설정(SUPABASE_URL, SUPABASE_KEY)이 없습니다.",
            )
        return supabase_url, supabase_key

    def _request(
        self, method: str, path: str, body: dict | None = None, access_token: str | None = None
    ) -> dict:
        supabase_url, supabase_key = self._config()
        headers = {"apikey": supabase_key, "Content-Type": "application/json"}
        if access_token:
            headers["Authorization"] = f"Bearer {access_token}"
        request = urllib.request.Request(
            f"{supabase_url}/auth/v1{path}",
            data=json.dumps(body).encode() if body else None,
            headers=headers,
            method=method,
        )
        try:
            with urllib.request.urlopen(request, timeout=10) as response:
                content = response.read()
        except urllib.error.HTTPError as error:
            if error.code >= 500:
                raise HTTPException(status_code=502, detail="Supabase 인증 서버 오류가 발생했습니다.")
            raise HTTPException(status_code=401, detail="로그인 상태가 유효하지 않습니다.")
        except (urllib.error.URLError, TimeoutError):
            raise HTTPException(status_code=502, detail="Supabase 서버에 연결할 수 없습니다.")
        return json.loads(content) if content else {}
