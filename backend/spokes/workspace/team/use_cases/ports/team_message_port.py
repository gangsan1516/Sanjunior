from abc import ABC, abstractmethod


class TeamMessagePort(ABC):

    @abstractmethod
    def list_messages(self) -> list[dict]:
        """방금 오간 채팅 메시지를 오래된 순서로 돌려줍니다."""

    @abstractmethod
    def add_message(self, author_email: str, message: str) -> dict:
        """채팅 메시지를 전달 목록에 넣고 돌려줍니다."""
