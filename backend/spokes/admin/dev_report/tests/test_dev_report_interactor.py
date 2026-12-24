import unittest
from datetime import datetime
from unittest.mock import patch

from pydantic import ValidationError

from backend.shared.login.model.google_login_model import LoginSession, LoginUser
from backend.spokes.admin.dev_report.adapter.inbound.api.v1.schema.dev_report_schema import DevReportSettings
from backend.spokes.admin.dev_report.use_cases.interactors.dev_report_interactor import KST, DevReportInteractor
from backend.spokes.admin.dev_report.use_cases.ports.code_host_port import CodeHostPort
from backend.spokes.admin.dev_report.use_cases.ports.dev_report_store_port import DevReportStorePort

SESSION = "backend.spokes.admin.dev_report.use_cases.interactors.dev_report_interactor.GoogleLoginService.get_session"
END = datetime(2026, 12, 23, 7, tzinfo=KST)


class FakeStore(DevReportStorePort):

    def __init__(self):
        self.settings = {"repository": "a/b", "to_email": "me@example.com", "is_enabled": True}
        self.reports = []

    def get_settings(self, access_token):
        return [self.settings]

    def update_settings(self, access_token, values):
        self.settings = values
        return [values]

    def list_reports(self, access_token):
        return self.reports

    def add_report(self, access_token, values):
        self.reports.append({**values, "report_id": 1, "created_at": "2026-12-23T00:00:00Z"})
        return self.reports[-1:]

    def begin_schedule(self, secret, report_date):
        if secret != "ok":
            raise PermissionError("거절")
        if any(row["report_date"] == report_date for row in self.reports):
            return []
        self.reports.append({"report_id": 7, "report_date": report_date, **self.settings})
        return self.reports[-1:]

    def finish_schedule(self, secret, report_id, status_key, message, error_message):
        self.reports[-1].update(status_key=status_key, message=message, error_message=error_message)


class FakeCodeHost(CodeHostPort):

    def __init__(self):
        self.commits, self.issues, self.open_issues, self.checks = [], [], [], []
        self.is_down = False
        self.period = None

    def _get(self, rows):
        if self.is_down:
            raise ConnectionError("GitHub에 연결할 수 없습니다.")
        return rows

    def list_commits(self, repository, since, until):
        self.period = (since, until)
        return self._get(self.commits)

    def list_issues(self, repository, since):
        return self._get(self.issues)

    def list_open_issues(self, repository):
        return self._get(self.open_issues)

    def list_checks(self, repository, sha):
        return self._get(self.checks)


class FakeMail:

    def __init__(self):
        self.sent = []
        self.is_down = False

    def send(self, payload):
        if self.is_down:
            raise ConnectionError("발송 실패")
        self.sent.append(payload)
        return {"id": "1"}


class TestDevReportInteractor(unittest.TestCase):

    def setUp(self):
        self.store, self.host, self.mail = FakeStore(), FakeCodeHost(), FakeMail()
        self.interactor = DevReportInteractor(self.store, self.host, self.mail)

    def login(self, is_admin):
        user = LoginUser(id="1", email="me@example.com", name=None, is_admin=is_admin)
        patcher = patch(SESSION, return_value=LoginSession(approved=True, user=user))
        patcher.start()
        self.addCleanup(patcher.stop)

    def compose(self):
        return self.interactor._compose("a/b", END - (END - datetime(2026, 12, 22, 18, tzinfo=KST)), END)

    def test_no_change_is_one_line(self):
        self.host.issues = [{"number": 1, "title": "예전 글", "created_at": "2026-12-01T00:00:00Z", "closed_at": None}]
        self.assertEqual(self.compose(), "변경 없음")
        self.assertEqual(self.host.period, ("2026-12-22T09:00:00Z", "2026-12-22T22:00:00Z"))

    def test_report_has_sections_links_and_check_results(self):
        self.host.commits = [{"sha": "abcdef123", "html_url": "https://g/c/abc", "commit": {"message": "feat: 새 화면\n\n본문"}}]
        self.host.checks = [{"name": "web", "state": "success"}, {"name": "saju", "state": "failure"}]
        issue = {"number": 3, "title": "버그", "html_url": "https://g/i/3", "created_at": "2026-12-22T10:00:00Z", "closed_at": None}
        self.host.issues = [issue]
        self.host.open_issues = [issue]
        message = self.compose()
        working, broken, next_steps, evidence = message.split("\n\n")
        self.assertIn("반영됨: feat: 새 화면", working)
        self.assertIn("배포·검사 성공: web", working)
        self.assertIn("새 문제: #3 버그", broken)
        self.assertIn("배포·검사 실패: saju", broken)
        self.assertIn("실패 원인 확인: saju", next_steps)
        self.assertIn("문제 처리: #3 버그", next_steps)
        self.assertIn("abcdef1 https://g/c/abc", evidence)

    def test_unread_data_is_marked_unconfirmed(self):
        self.host.is_down = True
        message = self.compose()
        self.assertNotIn("변경 없음", message)
        self.assertIn("커밋 확인 안 됨", message)
        self.assertIn("PR·문제 확인 안 됨", message)

    def test_saved_report_is_split_into_counted_sections(self):
        message = (
            "되는 것\n- 반영됨: 가\n- 그 외 3건\n\n안 되는 것\n- 확인된 문제 없음\n\n다음 할 일\n- PR 검토: #1 나\n\n"
            "근거\n- abc1234 https://github.com/a/b/commit/abc1234\n- https://github.com/a/b/pull/1"
        )
        sections = DevReportInteractor._sections(message)
        self.assertEqual(
            [(item.section_key, item.count) for item in sections],
            [("working", 4), ("broken", 0), ("next_step", 1), ("evidence", 2)],
        )
        self.assertEqual(
            [(line.text, line.url) for line in sections[3].lines],
            [("abc1234", "https://github.com/a/b/commit/abc1234"), ("", "https://github.com/a/b/pull/1")],
        )
        self.assertEqual(DevReportInteractor._sections("변경 없음"), [])

    def test_period_ends_at_seven(self):
        self.assertEqual(self.interactor._period_end(datetime(2026, 12, 23, 7, 0, 1, tzinfo=KST)), END)
        self.assertEqual(self.interactor._period_end(datetime(2026, 12, 23, 6, 59, tzinfo=KST)).day, 22)

    def test_only_admin_runs_and_failure_is_saved(self):
        self.login(False)
        for call in (self.interactor.get_settings, self.interactor.list_reports, self.interactor.run_now):
            with self.assertRaises(PermissionError):
                call("t")
        self.login(True)
        report = self.interactor.run_now("t")
        self.assertEqual((report.status_key, report.message, report.trigger_key), ("sent", "변경 없음", "manual"))
        self.assertEqual(self.mail.sent[0]["subject"], f"[개발 보고] {report.report_date}")
        self.mail.is_down = True
        failed = self.interactor.run_now("t")
        self.assertEqual((failed.status_key, failed.error_message), ("failed", "발송 실패"))

    def test_schedule_needs_secret_and_sends_once_a_day(self):
        for secret in (None, "", "wrong"):
            with self.assertRaises(PermissionError):
                self.interactor.run_schedule(secret)
        self.assertTrue(self.interactor.run_schedule("ok").started)
        self.assertFalse(self.interactor.run_schedule("ok").started)
        self.assertEqual(len(self.mail.sent), 1)
        self.assertEqual(self.store.reports[0]["status_key"], "sent")

    def test_settings_reject_bad_values(self):
        for repository, to_email in (("a", "a@b.co"), ("a/../b", "a@b.co"), ("a/b?x=1", "a@b.co"), ("a/b", "a@b.co,c@d.co")):
            with self.assertRaises(ValidationError):
                DevReportSettings(repository=repository, to_email=to_email, is_enabled=True)


if __name__ == "__main__":
    unittest.main()
