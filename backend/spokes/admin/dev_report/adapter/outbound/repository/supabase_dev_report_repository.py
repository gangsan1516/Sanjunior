import json
import os
import urllib.error
import urllib.parse
import urllib.request

from backend.spokes.admin.dev_report.use_cases.ports.dev_report_store_port import DevReportStorePort

SETTINGS_COLUMNS = "repository,to_email,is_enabled"
REPORT_COLUMNS = "report_id,report_date,trigger_key,status_key,repository,to_email,message,error_message,created_at"


class SupabaseDevReportRepository(DevReportStorePort):

    def __init__(self):
        pass

    def get_settings(self, access_token: str) -> list[dict]:
        return self._request("GET", "dev_report_settings", access_token, {"select": SETTINGS_COLUMNS})

    def update_settings(self, access_token: str, values: dict) -> list[dict]:
        params = {"select": SETTINGS_COLUMNS, "setting_id": "eq.1"}
        return self._request("PATCH", "dev_report_settings", access_token, params, values)

    def list_reports(self, access_token: str) -> list[dict]:
        params = {"select": REPORT_COLUMNS, "order": "created_at.desc", "limit": "30"}
        return self._request("GET", "dev_reports", access_token, params)

    def add_report(self, access_token: str, values: dict) -> list[dict]:
        return self._request("POST", "dev_reports", access_token, {"select": REPORT_COLUMNS}, values)

    def begin_schedule(self, secret: str, report_date: str) -> list[dict]:
        body = {"p_secret": secret, "p_report_date": report_date}
        return self._request("POST", "rpc/begin_scheduled_dev_report", None, {}, body)

    def finish_schedule(self, secret: str, report_id: int, status_key: str, message: str, error_message: str | None) -> None:
        body = {
            "p_secret": secret,
            "p_report_id": report_id,
            "p_status_key": status_key,
            "p_message": message,
            "p_error_message": error_message,
        }
        self._request("POST", "rpc/finish_scheduled_dev_report", None, {}, body)

    @staticmethod
    def _request(method: str, path: str, access_token: str | None, params: dict, body: dict | None = None) -> list[dict]:
        """관리자는 본인 토큰(RLS)으로, 예약 실행은 Supabase가 확인하는 비밀 값으로 요청합니다."""
        supabase_url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
        supabase_key = (os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY") or "").strip()
        if not supabase_url or not supabase_key:
            raise RuntimeError("백엔드에 Supabase 설정(SUPABASE_URL, SUPABASE_KEY)이 없습니다.")
        headers = {"apikey": supabase_key, "Content-Type": "application/json", "Prefer": "return=representation"}
        if access_token:
            headers["Authorization"] = f"Bearer {access_token}"
        http_request = urllib.request.Request(
            f"{supabase_url}/rest/v1/{path}?{urllib.parse.urlencode(params)}",
            data=json.dumps(body).encode("utf-8") if body is not None else None,
            headers=headers,
            method=method,
        )
        try:
            with urllib.request.urlopen(http_request, timeout=10) as response:
                content = response.read().decode("utf-8")
        except urllib.error.HTTPError as error:
            if error.code in (401, 403):
                raise PermissionError("개발 보고를 다룰 권한이 없습니다.") from error
            raise ConnectionError(f"개발 보고를 처리하지 못했습니다. ({error.code})") from error
        except (urllib.error.URLError, TimeoutError) as error:
            raise ConnectionError("Supabase 서버에 연결할 수 없습니다.") from error
        rows = json.loads(content) if content else []
        return rows if isinstance(rows, list) else []
