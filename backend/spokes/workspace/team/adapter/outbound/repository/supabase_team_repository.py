import json
import os
import urllib.error
import urllib.parse
import urllib.request

from backend.spokes.workspace.team.use_cases.ports.team_repository_port import TeamRepositoryPort

PROFILE_COLUMNS = "user_id,seat_id,nickname,color_key,accessory_key,role_key,position_x,position_y,has_joined,last_seen_at,is_checked_in,login_email,users(email)"


class SupabaseTeamRepository(TeamRepositoryPort):

    def __init__(self):
        pass

    def list_profiles(self, access_token: str) -> list[dict]:
        return self._request("GET", "team_profiles", access_token, {"select": PROFILE_COLUMNS, "order": "seat_id.asc"})

    def update_profile(self, access_token: str, user_id: str, values: dict) -> list[dict]:
        return self._request(
            "PATCH",
            "team_profiles",
            access_token,
            {"select": PROFILE_COLUMNS, "user_id": f"eq.{user_id}"},
            values,
        )

    def get_meeting(self, access_token: str) -> list[dict]:
        return self._request("GET", "team_meeting", access_token, {"select": "is_active"})

    def update_meeting(self, access_token: str, is_active: bool) -> list[dict]:
        return self._request(
            "PATCH",
            "team_meeting",
            access_token,
            {"select": "is_active", "meeting_id": "eq.1"},
            {"is_active": is_active},
        )

    @staticmethod
    def _request(
        method: str, table: str, access_token: str, params: dict, body: dict | None = None
    ) -> list[dict]:
        """로그인한 사용자의 토큰으로 요청하므로 Supabase의 접근 정책(RLS)이 함께 적용됩니다."""
        supabase_url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
        supabase_key = (os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY") or "").strip()
        if not supabase_url or not supabase_key:
            raise RuntimeError("백엔드에 Supabase 설정(SUPABASE_URL, SUPABASE_KEY)이 없습니다.")
        http_request = urllib.request.Request(
            f"{supabase_url}/rest/v1/{table}?{urllib.parse.urlencode(params)}",
            data=json.dumps(body).encode("utf-8") if body is not None else None,
            headers={
                "apikey": supabase_key,
                "Authorization": f"Bearer {access_token}",
                "Content-Type": "application/json",
                "Prefer": "return=representation",
            },
            method=method,
        )
        try:
            with urllib.request.urlopen(http_request, timeout=10) as response:
                rows = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            raise ConnectionError(f"팀원 정보를 처리하지 못했습니다. ({error.code})") from error
        except (urllib.error.URLError, TimeoutError) as error:
            raise ConnectionError("Supabase 서버에 연결할 수 없습니다.") from error
        if not isinstance(rows, list):
            raise ConnectionError("팀원 정보를 읽을 수 없습니다.")
        return rows
