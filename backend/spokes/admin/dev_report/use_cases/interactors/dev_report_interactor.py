import re
from collections.abc import Callable
from datetime import datetime, timedelta, timezone

from backend.shared.login.service.google_login_service import GoogleLoginService
from backend.spokes.admin.dev_report.adapter.inbound.api.v1.schema.dev_report_schema import (
    DevReport,
    DevReportLine,
    DevReportList,
    DevReportScheduleResult,
    DevReportSection,
    DevReportSettings,
)
from backend.spokes.admin.dev_report.adapter.outbound.repository.github_code_host_repository import (
    GithubCodeHostRepository,
)
from backend.spokes.admin.dev_report.adapter.outbound.repository.supabase_dev_report_repository import (
    SupabaseDevReportRepository,
)
from backend.spokes.admin.dev_report.use_cases.ports.code_host_port import CodeHostPort
from backend.spokes.admin.dev_report.use_cases.ports.dev_report_store_port import DevReportStorePort
from backend.spokes.admin.mail.adapter.outbound.repository.resend_mail_repository import ResendMailRepository
from backend.spokes.admin.mail.use_cases.ports.mail_repository_port import MailRepositoryPort

KST = timezone(timedelta(hours=9))
REPORT_HOUR = 7
PERIOD = timedelta(hours=13)  # 전날 18시부터 당일 7시까지
SENDER = "Sanjunior <noreply@sanjunior.com>"
SUBJECT_PREFIX = "[개발 보고]"
UNCONFIRMED = "확인 안 됨"
MAX_LINES = 5
# 보고 본문의 제목과, 항목이 없을 때 적는 안내 문장입니다.
SECTIONS = {
    "working": ("되는 것", "없음"),
    "broken": ("안 되는 것", "확인된 문제 없음"),
    "next_step": ("다음 할 일", "GitHub에 등록된 할 일 없음"),
    "evidence": ("근거", UNCONFIRMED),
}


class DevReportInteractor:
    """지난밤 개발 내용을 읽어 보고합니다. 저장소는 읽기만 하고, 확인하지 못한 것은 '확인 안 됨'으로 적습니다."""

    def __init__(
        self,
        store: DevReportStorePort | None = None,
        code_host: CodeHostPort | None = None,
        mail: MailRepositoryPort | None = None,
    ):
        self.store = store or SupabaseDevReportRepository()
        self.code_host = code_host or GithubCodeHostRepository()
        self.mail = mail or ResendMailRepository()

    def get_settings(self, access_token: str | None) -> DevReportSettings:
        self._require_admin(access_token)
        return self._settings(self.store.get_settings(access_token or ""))

    def update_settings(self, access_token: str | None, request: DevReportSettings) -> DevReportSettings:
        self._require_admin(access_token)
        return self._settings(self.store.update_settings(access_token or "", request.model_dump()))

    def list_reports(self, access_token: str | None) -> DevReportList:
        self._require_admin(access_token)
        return DevReportList(items=[self._report(row) for row in self.store.list_reports(access_token or "")])

    def run_now(self, access_token: str | None) -> DevReport:
        """가장 최근 아침 보고를 지금 만들어 메일로 보내고 저장합니다."""
        settings = self.get_settings(access_token)
        end = self._period_end(datetime.now(KST))
        status_key, message, error_message = self._deliver(settings.repository, settings.to_email, end)
        values = {
            "report_date": end.date().isoformat(),
            "trigger_key": "manual",
            "status_key": status_key,
            "repository": settings.repository,
            "to_email": settings.to_email,
            "message": message,
            "error_message": error_message,
        }
        rows = self.store.add_report(access_token or "", values)
        if not rows:
            raise ConnectionError("보고를 저장하지 못했습니다.")
        return self._report(rows[0])

    def run_schedule(self, secret: str | None) -> DevReportScheduleResult:
        """매일 아침 예약 실행입니다. 하루에 한 번만 보냅니다."""
        if not secret:
            raise PermissionError("예약 실행만 할 수 있습니다.")
        end = self._period_end(datetime.now(KST))
        rows = self.store.begin_schedule(secret, end.date().isoformat())
        if not rows:
            return DevReportScheduleResult(started=False)
        row = rows[0]
        status_key, message, error_message = self._deliver(row["repository"], row["to_email"], end)
        self.store.finish_schedule(secret, row["report_id"], status_key, message, error_message)
        return DevReportScheduleResult(started=True)

    def _deliver(self, repository: str, to_email: str, end: datetime) -> tuple[str, str, str | None]:
        message = self._compose(repository, end - PERIOD, end)
        payload = {
            "from": SENDER,
            "to": [to_email],
            "subject": f"{SUBJECT_PREFIX} {end.date().isoformat()}",
            "text": message,
        }
        try:
            self.mail.send(payload)
        except (LookupError, RuntimeError, ConnectionError) as error:
            return "failed", message, str(error)
        return "sent", message, None

    def _compose(self, repository: str, start: datetime, end: datetime) -> str:
        """되는 것, 안 되는 것, 다음 할 일, 근거를 한국어로 정리합니다. 변경이 없으면 한 줄만 씁니다."""
        since, until = self._utc(start), self._utc(end)
        commits, commits_error = self._read(lambda: self.code_host.list_commits(repository, since, until))
        issues, issues_error = self._read(lambda: self.code_host.list_issues(repository, since))
        opened, merged, closed = [], [], []
        for item in issues or []:
            if since <= item["created_at"] <= until:
                opened.append(item)
            if since <= (item.get("closed_at") or "") <= until:
                closed.append(item)
        merged = [item for item in closed if (item.get("pull_request") or {}).get("merged_at")]
        solved = [item for item in closed if not item.get("pull_request")]
        if commits == [] and issues is not None and not opened and not closed:
            return "변경 없음"

        working = [f"반영됨: {self._title(item['commit']['message'])}" for item in commits or []]
        working = self._limit(working)
        working += self._limit([f"PR 병합: {self._name(item)}" for item in merged])
        working += self._limit([f"문제 해결: {self._name(item)}" for item in solved])
        broken = self._limit([f"새 문제: {self._name(item)}" for item in opened if not item.get("pull_request")])
        next_steps = []

        if commits:
            checks, checks_error = self._read(lambda: self.code_host.list_checks(repository, commits[0]["sha"]))
            names = {
                state: ", ".join(check["name"] for check in checks or [] if check["state"] == state)
                for state in ("success", "failure", "pending")
            }
            if names["success"]:
                working.append(f"배포·검사 성공: {names['success']}")
            if names["failure"]:
                broken.append(f"배포·검사 실패: {names['failure']}")
                next_steps.append(f"실패 원인 확인: {names['failure']}")
            if names["pending"]:
                broken.append(f"배포·검사 결과 {UNCONFIRMED} (진행 중): {names['pending']}")
            if not checks:
                broken.append(f"배포·검사 결과 {UNCONFIRMED} ({checks_error or '등록된 결과 없음'})")
        if commits_error:
            broken.append(f"커밋 {UNCONFIRMED} ({commits_error})")
        if issues_error:
            broken.append(f"PR·문제 {UNCONFIRMED} ({issues_error})")

        waiting, waiting_error = self._read(lambda: self.code_host.list_open_issues(repository))
        next_steps += self._limit(
            [f"{'PR 검토' if item.get('pull_request') else '문제 처리'}: {self._name(item)}" for item in waiting or []]
        )
        if waiting_error:
            next_steps.append(f"열린 PR·문제 {UNCONFIRMED} ({waiting_error})")

        evidence = [f"{item['sha'][:7]} {item['html_url']}" for item in (commits or [])[:20]]
        evidence += [item["html_url"] for item in (opened + [item for item in closed if item not in opened])[:20]]
        lines_by_key = {"working": working, "broken": broken, "next_step": next_steps, "evidence": evidence}
        return "\n\n".join(
            f"{title}\n" + "\n".join(f"- {line}" for line in lines_by_key[key] or [empty])
            for key, (title, empty) in SECTIONS.items()
        )

    @staticmethod
    def _sections(message: str) -> list[DevReportSection]:
        """저장된 보고 본문을 항목별로 나눕니다. '변경 없음'처럼 제목이 없는 본문이면 빈 목록입니다."""
        keys = {title: key for key, (title, _) in SECTIONS.items()}
        sections: list[DevReportSection] = []
        for line in message.splitlines():
            if line in keys:
                sections.append(DevReportSection(section_key=keys[line], title=line, count=0, lines=[]))
            elif line.startswith("- ") and sections:
                section, text = sections[-1], line[2:]
                url = re.search(r"https://github\.com/\S+$", text)
                section.lines.append(
                    DevReportLine(text=text[: url.start()].strip() if url else text, url=url.group() if url else None)
                )
                rest = re.fullmatch(r"그 외 (\d+)건", text)
                if text != SECTIONS[section.section_key][1]:
                    section.count += int(rest.group(1)) if rest else 1
        return sections

    @staticmethod
    def _read(request: Callable[[], list[dict]]) -> tuple[list[dict] | None, str | None]:
        try:
            return request(), None
        except ConnectionError as error:
            return None, str(error)

    @staticmethod
    def _limit(lines: list[str]) -> list[str]:
        rest = len(lines) - MAX_LINES
        return lines if rest <= 0 else [*lines[:MAX_LINES], f"그 외 {rest}건"]

    @staticmethod
    def _title(text: str) -> str:
        return (text.strip().splitlines() or ["(제목 없음)"])[0][:100]

    def _name(self, item: dict) -> str:
        return f"#{item['number']} {self._title(item['title'])}"

    @staticmethod
    def _period_end(now: datetime) -> datetime:
        end = now.replace(hour=REPORT_HOUR, minute=0, second=0, microsecond=0)
        return end if now >= end else end - timedelta(days=1)

    @staticmethod
    def _utc(value: datetime) -> str:
        return value.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    @staticmethod
    def _require_admin(access_token: str | None) -> None:
        session = GoogleLoginService().get_session(access_token)
        if not session.approved or not session.user:
            raise PermissionError("로그인이 필요합니다.")
        if not session.user.is_admin:
            raise PermissionError("관리자만 개발 보고를 볼 수 있습니다.")

    @staticmethod
    def _settings(rows: list[dict]) -> DevReportSettings:
        if not rows:
            raise PermissionError("Supabase가 요청을 승인하지 않았습니다.")
        row = rows[0]
        return DevReportSettings(repository=row["repository"], to_email=row["to_email"], is_enabled=row["is_enabled"])

    @classmethod
    def _report(cls, row: dict) -> DevReport:
        return DevReport(
            report_id=row["report_id"],
            report_date=row["report_date"],
            trigger_key=row["trigger_key"],
            status_key=row["status_key"],
            repository=row["repository"],
            to_email=row["to_email"],
            message=row["message"],
            sections=cls._sections(row["message"]),
            error_message=row["error_message"],
            created_at=row["created_at"],
        )
