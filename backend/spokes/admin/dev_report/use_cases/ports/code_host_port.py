from abc import ABC, abstractmethod


class CodeHostPort(ABC):
    """저장소를 읽기만 합니다. 코드 수정, 병합, 배포 기능은 두지 않습니다."""

    @abstractmethod
    def list_commits(self, repository: str, since: str, until: str) -> list[dict]:
        """기본 브랜치의 커밋을 최신순으로 돌려줍니다."""

    @abstractmethod
    def list_issues(self, repository: str, since: str) -> list[dict]:
        """since 이후 바뀐 PR과 문제를 돌려줍니다."""

    @abstractmethod
    def list_open_issues(self, repository: str) -> list[dict]:
        """열려 있는 PR과 문제를 돌려줍니다."""

    @abstractmethod
    def list_checks(self, repository: str, sha: str) -> list[dict]:
        """커밋의 배포·검사 결과를 {name, state}로 돌려줍니다. state는 success, failure, pending입니다."""
