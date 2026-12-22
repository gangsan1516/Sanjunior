from abc import ABC, abstractmethod


class MailRepositoryPort(ABC):

    @abstractmethod
    def send(self, payload: dict) -> dict:
        """메일을 발송하고 발송 결과를 돌려줍니다."""

    @abstractmethod
    def get(self, mail_id: str) -> dict:
        """메일 한 통을 돌려줍니다."""

    @abstractmethod
    def list_all(self) -> list[dict]:
        """발송 기록 전체를 최신순으로 돌려줍니다."""
