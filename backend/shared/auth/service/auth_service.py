from datetime import datetime
import json
import os
import urllib.error
import urllib.request

from backend.shared.auth.model.auth_model import (
    AuthUser,
    LoginRequest,
    LoginResult,
    PasswordChangeRequest,
    PasswordChangeResult,
    SessionResult,
)
from backend.shared.login.service.admin_service import is_admin

PASSWORD_MIN_LENGTH = 8
PASSWORD_MAX_BYTES = 72  # Supabase가 저장할 수 있는 최대 길이입니다.
PASSWORD_ERRORS = {
    "same_password": "지금 쓰는 비밀번호와 다른 비밀번호를 입력해 주세요.",
    "weak_password": "너무 쉬운 비밀번호입니다. 다른 비밀번호를 입력해 주세요.",
    "reauthentication_needed": "로그인한 지 오래됐습니다. 다시 로그인한 뒤 바꿔 주세요.",
}


class AuthService:

    def __init__(self):
        pass

    def login(self, request: LoginRequest) -> LoginResult:
        """이메일·비밀번호를 Supabase Auth로 확인하고 로그인 토큰을 돌려줍니다."""
        email = request.email.strip()
        password = request.password
        if not email or not password:
            raise ValueError("이메일과 비밀번호를 입력해 주세요.")

        # 프론트에서 넘어온 이메일과 진입 시간을 남기는 로그입니다.
        entered_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        print(f"[LOGIN] email={email}, entered_at={entered_at}", flush=True)

        supabase_url, supabase_key = self._supabase_config()
        http_request = urllib.request.Request(
            f"{supabase_url}/auth/v1/token?grant_type=password",
            data=json.dumps({"email": email, "password": password}).encode("utf-8"),
            headers={
                "apikey": supabase_key,
                "Content-Type": "application/json",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(http_request, timeout=10) as response:
                result = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            raise PermissionError(self._login_error_message(error)) from error
        except urllib.error.URLError as error:
            raise ConnectionError("Supabase 서버에 연결할 수 없습니다.") from error

        access_token = result.get("access_token") if isinstance(result, dict) else None
        user = result.get("user") if isinstance(result, dict) else None
        if not access_token or not isinstance(user, dict) or not user.get("id"):
            raise PermissionError("Supabase 로그인 승인을 받지 못했습니다.")

        return LoginResult(approved=True, access_token=access_token, user=self._auth_user(user))

    def verify_session(self, authorization: str | None) -> SessionResult:
        """Bearer 토큰이 Supabase에서 유효한지 확인하고 로그인 사용자를 돌려줍니다."""
        scheme, _, access_token = (authorization or "").partition(" ")
        if scheme.lower() != "bearer" or not access_token.strip():
            raise PermissionError("로그인 상태가 유효하지 않습니다.")

        supabase_url, supabase_key = self._supabase_config()
        http_request = urllib.request.Request(
            f"{supabase_url}/auth/v1/user",
            headers={
                "apikey": supabase_key,
                "Authorization": f"Bearer {access_token.strip()}",
            },
            method="GET",
        )

        try:
            with urllib.request.urlopen(http_request, timeout=10) as response:
                user = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            if error.code >= 500:
                raise ConnectionError("Supabase 인증 서버 오류가 발생했습니다.") from error
            raise PermissionError("로그인 상태가 만료되었습니다.") from error
        except urllib.error.URLError as error:
            raise ConnectionError("Supabase 서버에 연결할 수 없습니다.") from error

        if not isinstance(user, dict) or not user.get("id"):
            raise PermissionError("로그인 상태가 유효하지 않습니다.")

        return SessionResult(approved=True, user=self._auth_user(user))

    def change_password(self, authorization: str | None, request: PasswordChangeRequest) -> PasswordChangeResult:
        """현재 비밀번호를 다시 확인한 뒤 새 비밀번호로 바꿉니다."""
        new_password = request.new_password
        if len(new_password) < PASSWORD_MIN_LENGTH:
            raise ValueError(f"새 비밀번호는 {PASSWORD_MIN_LENGTH}자 이상이어야 합니다.")
        if len(new_password.encode("utf-8")) > PASSWORD_MAX_BYTES:
            raise ValueError("새 비밀번호가 너무 깁니다.")
        if new_password == request.current_password:
            raise ValueError(PASSWORD_ERRORS["same_password"])

        email = self.verify_session(authorization).user.email
        if not email:
            raise ValueError("이메일로 로그인하는 계정만 비밀번호를 바꿀 수 있습니다.")
        try:
            self.login(LoginRequest(email=email, password=request.current_password))
        except PermissionError as error:
            # 로그인 만료(401)와 구분되도록 입력 오류(400)로 알립니다.
            raise ValueError("현재 비밀번호가 올바르지 않습니다.") from error

        # 지금 로그인한 토큰으로 바꾸므로 이 로그인은 유지됩니다.
        supabase_url, supabase_key = self._supabase_config()
        http_request = urllib.request.Request(
            f"{supabase_url}/auth/v1/user",
            data=json.dumps({"password": new_password}).encode("utf-8"),
            headers={
                "apikey": supabase_key,
                "Authorization": authorization or "",
                "Content-Type": "application/json",
            },
            method="PUT",
        )
        try:
            with urllib.request.urlopen(http_request, timeout=10) as response:
                user = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            if error.code == 401:
                raise PermissionError("로그인 상태가 만료되었습니다.") from error
            message = self._password_error_message(error)
            if message:
                raise ValueError(message) from error
            raise ConnectionError("비밀번호를 바꾸지 못했습니다. 잠시 뒤 다시 시도해 주세요.") from error
        except urllib.error.URLError as error:
            raise ConnectionError("Supabase 서버에 연결할 수 없습니다.") from error
        if not isinstance(user, dict) or not user.get("id"):
            raise ConnectionError("Supabase가 비밀번호 변경을 승인하지 않았습니다.")
        return PasswordChangeResult(changed=True)

    @staticmethod
    def _password_error_message(error: urllib.error.HTTPError) -> str | None:
        try:
            body = json.loads(error.read().decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            return None
        return PASSWORD_ERRORS.get(str(body.get("error_code"))) if isinstance(body, dict) else None

    @staticmethod
    def _auth_user(user: dict) -> AuthUser:
        email = user.get("email")
        return AuthUser(id=str(user["id"]), email=email, is_admin=is_admin(email))

    @staticmethod
    def _supabase_config() -> tuple[str, str]:
        supabase_url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
        supabase_key = (
            os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY") or ""
        ).strip()
        if not supabase_url.startswith(("http://", "https://")) or not supabase_key:
            raise RuntimeError("백엔드에 Supabase 설정(SUPABASE_URL, SUPABASE_KEY)이 없습니다.")
        return supabase_url, supabase_key

    @staticmethod
    def _login_error_message(error: urllib.error.HTTPError) -> str:
        message = "아이디(이메일) 또는 비밀번호가 올바르지 않습니다."
        try:
            body = json.loads(error.read().decode("utf-8"))
            detail = body.get("error_description") or body.get("msg") or ""
        except (ValueError, UnicodeDecodeError, AttributeError):
            return message
        if "Email not confirmed" in detail:
            return "이메일 인증이 완료되지 않았습니다."
        if error.code >= 500:
            return "Supabase 인증 서버 오류가 발생했습니다."
        return message
