from abc import ABC, abstractmethod


class TeamRepositoryPort(ABC):

    @abstractmethod
    def list_profiles(self, access_token: str) -> list[dict]:
        """팀원 프로필을 자리 순서로 돌려줍니다."""

    @abstractmethod
    def update_profile(self, access_token: str, user_id: str, values: dict) -> list[dict]:
        """프로필을 바꾸고 바뀐 행을 돌려줍니다. 권한이 없으면 빈 목록입니다."""

    @abstractmethod
    def get_meeting(self, access_token: str) -> list[dict]:
        """회의 상태 행을 돌려줍니다."""

    @abstractmethod
    def update_meeting(self, access_token: str, is_active: bool) -> list[dict]:
        """회의 상태를 바꾸고 바뀐 행을 돌려줍니다. 권한이 없으면 빈 목록입니다."""
