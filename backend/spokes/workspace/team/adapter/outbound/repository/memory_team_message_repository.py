from collections import deque
from datetime import datetime, timedelta, timezone
from threading import Lock

from backend.spokes.workspace.team.use_cases.ports.team_message_port import TeamMessagePort

# 메시지는 DB나 파일에 저장하지 않습니다. 팀원들에게 전달될 동안만 메모리에 두고 버립니다.
KEEP_FOR = timedelta(minutes=10)
MAX_MESSAGES = 100


class MemoryTeamMessageRepository(TeamMessagePort):

    # 요청마다 객체를 새로 만들므로 목록은 클래스에 두고 함께 씁니다.
    _rows: deque[dict] = deque(maxlen=MAX_MESSAGES)
    _lock = Lock()

    def __init__(self):
        pass

    def list_messages(self) -> list[dict]:
        with self._lock:
            self._drop_old()
            return list(self._rows)

    def add_message(self, author_email: str, message: str) -> dict:
        with self._lock:
            self._drop_old()
            now = datetime.now(timezone.utc)
            # 서버가 다시 켜져도 번호가 겹치지 않도록 시각(마이크로초)을 번호로 씁니다.
            message_id = int(now.timestamp() * 1_000_000)
            if self._rows:
                message_id = max(message_id, self._rows[-1]["message_id"] + 1)
            row = {"message_id": message_id, "author_email": author_email, "message": message, "created_at": now.isoformat()}
            self._rows.append(row)
            return row

    def _drop_old(self) -> None:
        oldest = datetime.now(timezone.utc) - KEEP_FOR
        while self._rows and datetime.fromisoformat(self._rows[0]["created_at"]) < oldest:
            self._rows.popleft()
