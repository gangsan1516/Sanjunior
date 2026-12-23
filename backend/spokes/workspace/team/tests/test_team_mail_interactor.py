import base64
import unittest
from types import SimpleNamespace

from backend.spokes.workspace.team.use_cases.interactors.team_mail_interactor import TeamMailInteractor
from backend.spokes.workspace.team.use_cases.ports.team_mail_repository_port import TeamMailRepositoryPort


def encoded(text: str) -> dict:
    return {"data": base64.urlsafe_b64encode(text.encode()).decode().rstrip("=")}


def mail(payload: dict) -> dict:
    headers = [{"name": "From", "value": '"홍길동" <hong@example.com>'}, {"name": "Subject", "value": "안녕하세요"}]
    return {"id": "m1", "internalDate": "1700000000000", "labelIds": ["INBOX", "UNREAD"], "snippet": "A &amp; B",
            "payload": {"headers": headers, **payload}}


class FakeMailRepository(TeamMailRepositoryPort):

    def __init__(self):
        self.revoked = []
        self.mail = mail({"mimeType": "text/plain", "body": encoded("본문")})

    def login_url(self, redirect_uri: str, state: str) -> str:
        return state

    def exchange_code(self, code: str, redirect_uri: str) -> str:
        return "1//token.with.dots"

    def refresh(self, refresh_token: str) -> str | None:
        return None if refresh_token == "expired" else refresh_token

    def revoke(self, refresh_token: str) -> None:
        self.revoked.append(refresh_token)

    def list_mails(self, access_token: str, page_token: str | None) -> tuple[list[dict], str | None]:
        return [self.mail], "next"

    def get_mail(self, access_token: str, mail_id: str) -> dict:
        return self.mail


class TestTeamMailInteractor(unittest.TestCase):

    def setUp(self):
        self.repository = FakeMailRepository()
        self.user = SimpleNamespace(id="a", is_admin=False)
        team = SimpleNamespace(require_member=lambda token: self.user)
        self.interactor = TeamMailInteractor(self.repository, team)

    def test_connect_and_read_own_mail(self):
        state, state_cookie = self.interactor.start("t", "uri")
        cookie = self.interactor.finish("code", state, state_cookie, "uri")
        self.assertEqual(cookie, "a.1//token.with.dots")
        page = self.interactor.list_inbox("t", cookie, None)
        item = page.items[0]
        self.assertEqual((page.connected, page.next_page_token), (True, "next"))
        self.assertEqual((item.from_name, item.subject, item.snippet, item.is_unread), ("홍길동", "안녕하세요", "A & B", True))
        self.assertEqual(self.interactor.get_mail("t", cookie, "m1").message, "본문")

    def test_forged_state_is_rejected(self):
        for state_cookie in (None, "", "a.", "a.other"):
            with self.assertRaises(PermissionError):
                self.interactor.finish("code", "state", state_cookie, "uri")

    def test_other_users_and_admin_cannot_use_my_connection(self):
        self.user = SimpleNamespace(id="b", is_admin=True)
        self.assertFalse(self.interactor.list_inbox("t", "a.token", None).connected)
        with self.assertRaises(PermissionError):
            self.interactor.get_mail("t", "a.token", "m1")
        self.interactor.disconnect("t", "a.token")
        self.assertEqual(self.repository.revoked, [])

    def test_missing_or_expired_connection(self):
        self.assertFalse(self.interactor.list_inbox("t", None, None).connected)
        self.assertFalse(self.interactor.list_inbox("t", "a.expired", None).connected)
        self.interactor.disconnect("t", "a.token")
        self.assertEqual(self.repository.revoked, ["token"])

    def test_html_mail_becomes_plain_text(self):
        html = "<head><title>x</title></head><style>p{}</style><p>첫 줄&nbsp;A &lt;B&gt;</p><script>alert(1)</script><div>둘째<br>셋째</div>"
        attachment = {"mimeType": "text/plain", "filename": "a.txt", "body": encoded("첨부")}
        self.repository.mail = mail({"mimeType": "multipart/mixed", "parts": [
            attachment, {"mimeType": "multipart/alternative", "parts": [{"mimeType": "text/html", "body": encoded(html)}]}]})
        self.assertEqual(self.interactor.get_mail("t", "a.token", "m1").message, "첫 줄 A <B>\n둘째\n셋째")


if __name__ == "__main__":
    unittest.main()
