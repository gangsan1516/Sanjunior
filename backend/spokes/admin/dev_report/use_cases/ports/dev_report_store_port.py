from abc import ABC, abstractmethod


class DevReportStorePort(ABC):

    @abstractmethod
    def get_settings(self, access_token: str) -> list[dict]:
        """보고 설정을 돌려줍니다."""

    @abstractmethod
    def update_settings(self, access_token: str, values: dict) -> list[dict]:
        """보고 설정을 바꿉니다."""

    @abstractmethod
    def list_reports(self, access_token: str) -> list[dict]:
        """최근 보고를 최신순으로 돌려줍니다."""

    @abstractmethod
    def add_report(self, access_token: str, values: dict) -> list[dict]:
        """직접 실행한 보고를 저장합니다."""

    @abstractmethod
    def begin_schedule(self, secret: str, report_date: str) -> list[dict]:
        """오늘 예약 보고를 시작합니다. 이미 시작했거나 꺼져 있으면 빈 목록입니다."""

    @abstractmethod
    def finish_schedule(self, secret: str, report_id: int, status_key: str, message: str, error_message: str | None) -> None:
        """예약 보고의 결과를 저장합니다."""
