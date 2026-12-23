import io
import json
import os
import unittest
import urllib.error
from unittest.mock import patch

from backend.shared.auth.model.auth_model import PasswordChangeRequest
from backend.shared.auth.service.auth_service import AuthService

USER = {"id": "1", "email": "a@example.com"}


class FakeSupabase:
    """현재 비밀번호가 old-password인 Supabase Auth입니다."""

    def __init__(self, put_error: tuple[int, str] | None = None):
        self.put_error = put_error
        self.changes = []

    def __call__(self, request, timeout):
        body = json.loads(request.data) if request.data else {}
        if "grant_type=password" in request.full_url:
            if body["password"] != "old-password":
                raise self.error(400, "invalid_credentials")
            return self.reply({"access_token": "new-login", "user": USER})
        if request.get_header("Authorization") != "Bearer mine":
            raise self.error(401, "bad_jwt")
        if request.get_method() == "PUT":
            if self.put_error:
                raise self.error(*self.put_error)
            self.changes.append(body["password"])
        return self.reply(USER)

    @staticmethod
    def reply(body: dict) -> io.BytesIO:
        return io.BytesIO(json.dumps(body).encode())

    @staticmethod
    def error(code: int, error_code: str) -> urllib.error.HTTPError:
        return urllib.error.HTTPError("url", code, "", None, io.BytesIO(json.dumps({"error_code": error_code}).encode()))


class TestAuthService(unittest.TestCase):

    def change(self, supabase: FakeSupabase, current: str = "old-password", new: str = "new-password", token: str = "Bearer mine"):
        with patch("urllib.request.urlopen", supabase), patch.dict(
            os.environ, {"SUPABASE_URL": "https://example.com", "SUPABASE_KEY": "key"}
        ):
            return AuthService().change_password(token, PasswordChangeRequest(current_password=current, new_password=new))

    def test_changes_password(self):
        supabase = FakeSupabase()
        self.assertTrue(self.change(supabase).changed)
        self.assertEqual(supabase.changes, ["new-password"])

    def test_wrong_input_changes_nothing(self):
        supabase = FakeSupabase()
        for values in ({"current": "wrong"}, {"new": "short"}, {"new": "가" * 25}, {"new": "old-password"}):
            with self.assertRaises(ValueError):
                self.change(supabase, **values)
        for token in ("", "Bearer ", "Bearer other"):
            with self.assertRaises(PermissionError):
                self.change(supabase, token=token)
        self.assertEqual(supabase.changes, [])

    def test_supabase_rejection_is_reported(self):
        with self.assertRaisesRegex(ValueError, "너무 쉬운"):
            self.change(FakeSupabase((422, "weak_password")))
        with self.assertRaises(PermissionError):
            self.change(FakeSupabase((401, "bad_jwt")))
        with self.assertRaises(ConnectionError):
            self.change(FakeSupabase((500, "unexpected_failure")))


if __name__ == "__main__":
    unittest.main()
