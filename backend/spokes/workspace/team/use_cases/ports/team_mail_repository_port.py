from abc import ABC, abstractmethod


class TeamMailRepositoryPort(ABC):

    @abstractmethod
    def login_url(self, redirect_uri: str, state: str) -> str:
        """메일 읽기 권한을 요청하는 구글 화면 주소를 돌려줍니다."""

    @abstractmethod
    def exchange_code(self, code: str, redirect_uri: str) -> str:
        """구글이 준 일회용 코드를 연결 토큰(refresh token)으로 바꿉니다."""

    @abstractmethod
    def refresh(self, refresh_token: str) -> str | None:
        """메일을 읽을 접근 토큰을 돌려줍니다. 연결이 끊겼거나 만료됐으면 None입니다."""

    @abstractmethod
    def revoke(self, refresh_token: str) -> None:
        """구글에서 연결을 끊습니다."""

    @abstractmethod
    def list_mails(self, access_token: str, page_token: str | None) -> tuple[list[dict], str | None]:
        """받은편지함의 메일(본문 제외)과 다음 페이지 표시를 돌려줍니다."""

    @abstractmethod
    def get_mail(self, access_token: str, mail_id: str) -> dict:
        """메일 한 통을 본문과 함께 돌려줍니다."""

    @abstractmethod
    def send_mail(self, access_token: str, raw: str, thread_id: str | None) -> dict:
        """base64url로 바꾼 메일을 본인 계정으로 보냅니다. thread_id가 있으면 그 대화에 이어집니다."""
