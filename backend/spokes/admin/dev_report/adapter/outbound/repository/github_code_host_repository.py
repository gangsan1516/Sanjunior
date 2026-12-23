import json
import os
import urllib.error
import urllib.parse
import urllib.request

from backend.spokes.admin.dev_report.use_cases.ports.code_host_port import CodeHostPort

GITHUB_URL = "https://api.github.com/repos"


class GithubCodeHostRepository(CodeHostPort):

    def __init__(self):
        pass

    def list_commits(self, repository: str, since: str, until: str) -> list[dict]:
        return self._list(f"{repository}/commits", {"since": since, "until": until, "per_page": "100"})

    def list_issues(self, repository: str, since: str) -> list[dict]:
        return self._list(f"{repository}/issues", {"state": "all", "since": since, "per_page": "100"})

    def list_open_issues(self, repository: str) -> list[dict]:
        return self._list(f"{repository}/issues", {"state": "open", "per_page": "100"})

    def list_checks(self, repository: str, sha: str) -> list[dict]:
        statuses = self._get(f"{repository}/commits/{sha}/status", {"per_page": "100"}).get("statuses") or []
        runs = self._get(f"{repository}/commits/{sha}/check-runs", {"per_page": "100"}).get("check_runs") or []
        checks = [
            {"name": item["context"], "state": "failure" if item["state"] == "error" else item["state"]}
            for item in statuses
        ]
        for run in runs:
            conclusion = run.get("conclusion")
            if conclusion in ("neutral", "skipped"):
                continue
            state = "pending" if conclusion is None else "success" if conclusion == "success" else "failure"
            checks.append({"name": run["name"], "state": state})
        return checks

    def _list(self, path: str, params: dict) -> list[dict]:
        rows = self._get(path, params)
        if not isinstance(rows, list):
            raise ConnectionError("GitHub 응답을 읽을 수 없습니다.")
        return rows

    @staticmethod
    def _get(path: str, params: dict):
        """읽기(GET) 요청만 보냅니다. 비공개 저장소는 GITHUB_TOKEN이 있어야 읽을 수 있습니다."""
        headers = {"Accept": "application/vnd.github+json", "User-Agent": "dev-report"}
        token = os.getenv("GITHUB_TOKEN", "").strip()
        if token:
            headers["Authorization"] = f"Bearer {token}"
        http_request = urllib.request.Request(f"{GITHUB_URL}/{path}?{urllib.parse.urlencode(params)}", headers=headers)
        try:
            with urllib.request.urlopen(http_request, timeout=10) as response:
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            if error.code == 404:
                message = "저장소를 찾을 수 없습니다. 비공개 저장소라면 GitHub 연결이 필요합니다."
            elif error.code in (403, 429):
                message = "GitHub 요청 한도를 넘었거나 권한이 없습니다."
            else:
                message = f"GitHub에서 읽지 못했습니다. ({error.code})"
            raise ConnectionError(message) from error
        except (urllib.error.URLError, TimeoutError, ValueError) as error:
            raise ConnectionError("GitHub에 연결할 수 없습니다.") from error
