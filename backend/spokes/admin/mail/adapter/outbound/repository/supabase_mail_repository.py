import json
import os
import urllib.error
import urllib.request


class SupabaseMailRepository:

    def __init__(self):
        pass

    def list_users(self, access_token: str) -> list[dict]:
        """users 테이블의 회원 목록을 관리자 로그인 토큰으로 읽습니다."""
        supabase_url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
        supabase_key = (os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY") or "").strip()
        if not supabase_url or not supabase_key:
            raise RuntimeError("백엔드에 Supabase 설정(SUPABASE_URL, SUPABASE_KEY)이 없습니다.")
        http_request = urllib.request.Request(
            f"{supabase_url}/rest/v1/users?select=user_id,name,email,team,role&order=team.asc,name.asc",
            headers={"apikey": supabase_key, "Authorization": f"Bearer {access_token}"},
            method="GET",
        )
        try:
            with urllib.request.urlopen(http_request, timeout=10) as response:
                rows = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            raise ConnectionError(f"회원 목록을 불러오지 못했습니다. ({error.code})") from error
        except (urllib.error.URLError, TimeoutError) as error:
            raise ConnectionError("Supabase 서버에 연결할 수 없습니다.") from error
        if not isinstance(rows, list):
            raise ConnectionError("회원 목록을 읽을 수 없습니다.")
        return [row for row in rows if isinstance(row, dict)]
