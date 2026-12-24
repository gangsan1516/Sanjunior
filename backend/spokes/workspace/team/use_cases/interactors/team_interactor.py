from datetime import datetime, timedelta, timezone

from backend.shared.login.model.google_login_model import LoginUser
from backend.shared.login.service.google_login_service import GoogleLoginService
from backend.spokes.workspace.team.adapter.inbound.api.v1.schema.team_schema import (
    TeamMeeting,
    TeamMembership,
    TeamMessage,
    TeamMessageCreate,
    TeamMessageList,
    TeamPositionUpdate,
    TeamProfile,
    TeamProfileList,
    TeamProfileUpdate,
)
from backend.spokes.workspace.team.adapter.outbound.repository.memory_team_message_repository import (
    MemoryTeamMessageRepository,
)
from backend.spokes.workspace.team.adapter.outbound.repository.supabase_team_repository import SupabaseTeamRepository
from backend.spokes.workspace.team.use_cases.ports.team_message_port import TeamMessagePort
from backend.spokes.workspace.team.use_cases.ports.team_repository_port import TeamRepositoryPort

# 작업실 화면은 1분마다 신호를 보냅니다. 이 시간 동안 신호가 없으면 창을 닫은 것으로 봅니다.
AWAY_AFTER = timedelta(minutes=5)


class TeamInteractor:

    def __init__(self, repository: TeamRepositoryPort | None = None, messages: TeamMessagePort | None = None):
        self.repository = repository or SupabaseTeamRepository()
        self.messages = messages or MemoryTeamMessageRepository()

    def list_profiles(self, access_token: str | None) -> TeamProfileList:
        """팀원과 관리자에게만 팀원 프로필과 회의 상태를 돌려줍니다."""
        items = self._visible_profiles(access_token, self._require_user(access_token))
        rows = self.repository.get_meeting(access_token or "")
        return TeamProfileList(items=items, meeting_active=bool(rows and rows[0]["is_active"]))

    def get_membership(self, access_token: str | None) -> TeamMembership:
        """로그인한 사람이 팀원인지 알려 줍니다. 팀원이면 접속 시각을 남기고, 캐릭터가 없었으면 건물 밖에 나타납니다."""
        try:
            own = self._own_profiles(access_token)
        except PermissionError:
            return TeamMembership(is_member=False)
        for item in own:
            values = {"last_seen_at": datetime.now(timezone.utc).isoformat()}
            if not item.has_joined:
                values |= {"has_joined": True, "is_checked_in": False, "position_x": None, "position_y": None}
            self._save(access_token, item.user_id, values)
        return TeamMembership(is_member=bool(own))

    def leave(self, access_token: str | None) -> None:
        """로그아웃하는 팀원의 캐릭터를 작업실에서 없앱니다. 닉네임, 역할, 모습은 남겨 둡니다."""
        for item in self._own_profiles(access_token):
            self._save(
                access_token,
                item.user_id,
                {"has_joined": False, "is_checked_in": False, "position_x": None, "position_y": None},
            )

    def _own_profiles(self, access_token: str | None) -> list[TeamProfile]:
        return [item for item in self._visible_profiles(access_token, self._require_user(access_token)) if item.is_own]

    def require_member(self, access_token: str | None) -> LoginUser:
        """로그인한 팀원이나 관리자인지 확인합니다."""
        user = self._require_user(access_token)
        self._visible_profiles(access_token, user)
        return user

    def update_meeting(self, access_token: str | None, request: TeamMeeting) -> TeamMeeting:
        """회의를 시작하거나 끝냅니다. 팀원과 관리자 모두 할 수 있습니다."""
        self._visible_profiles(access_token, self._require_user(access_token))
        rows = self.repository.update_meeting(access_token or "", request.is_active)
        if not rows:
            raise PermissionError("Supabase가 변경을 승인하지 않았습니다.")
        return TeamMeeting(is_active=rows[0]["is_active"])

    def list_messages(self, access_token: str | None) -> TeamMessageList:
        """방금 오간 팀 채팅을 오래된 순서로 돌려줍니다. 팀원과 관리자만 볼 수 있습니다."""
        user, authors = self._chat_members(access_token)
        return TeamMessageList(items=[self._message(row, user, authors) for row in self.messages.list_messages()])

    def add_message(self, access_token: str | None, request: TeamMessageCreate) -> TeamMessage:
        """팀 채팅에 메시지를 보냅니다. 저장하지 않습니다. 팀원과 관리자 모두 할 수 있습니다."""
        user, authors = self._chat_members(access_token)
        row = self.messages.add_message((user.email or "").strip().lower(), request.message)
        return self._message(row, user, authors)

    def _chat_members(self, access_token: str | None) -> tuple[LoginUser, dict[str, TeamProfile]]:
        """로그인한 사람과, 이메일로 찾는 팀원 프로필을 돌려줍니다. 팀원이나 관리자가 아니면 거절합니다."""
        user = self._require_user(access_token)
        rows = self.repository.list_profiles(access_token or "")
        items = [self._profile(row, user) for row in rows]
        if not user.is_admin and not any(item.is_own for item in items):
            raise PermissionError("팀원만 채팅할 수 있습니다.")
        return user, {email: item for row, item in zip(rows, items) for email in self._emails(row)}

    @staticmethod
    def _message(row: dict, user: LoginUser, authors: dict[str, TeamProfile]) -> TeamMessage:
        # 이메일은 화면에 보내지 않고 닉네임으로 바꿉니다. 팀원 명단에 없는 작성자는 관리자입니다.
        email = row["author_email"]
        author = authors.get(email)
        return TeamMessage(
            message_id=row["message_id"],
            nickname=author.nickname if author else "관리자",
            color_key=author.color_key if author else None,
            message=row["message"],
            created_at=row["created_at"],
            is_own=author.is_own if author else email == (user.email or "").strip().lower(),
        )

    def update_profile(
        self, access_token: str | None, user_id: str, request: TeamProfileUpdate | TeamPositionUpdate
    ) -> TeamProfile:
        """본인의 꾸미기 설정이나 위치를 바꿉니다. 관리자는 모든 프로필을 바꿀 수 있습니다."""
        return self._save(access_token, user_id, request.model_dump())

    def check_in(self, access_token: str | None, user_id: str, request: TeamProfileUpdate) -> TeamProfile:
        """꾸미기 설정을 저장하고 자기 책상으로 출근합니다. 저장된 위치가 없으면 자기 책상입니다."""
        values = {**request.model_dump(), "is_checked_in": True, "position_x": None, "position_y": None}
        return self._save(access_token, user_id, values)

    def check_out(self, access_token: str | None, user_id: str) -> TeamProfile:
        """건물 밖으로 퇴근합니다."""
        return self._save(access_token, user_id, {"is_checked_in": False, "position_x": None, "position_y": None})

    def _save(self, access_token: str | None, user_id: str, values: dict) -> TeamProfile:
        user = self._require_user(access_token)
        target = next(
            (item for item in self._visible_profiles(access_token, user) if item.user_id == user_id), None
        )
        if target is None:
            raise LookupError("팀원을 찾을 수 없습니다.")
        if not target.can_edit:
            raise PermissionError("본인의 로봇만 바꿀 수 있습니다.")
        rows = self.repository.update_profile(access_token or "", user_id, values)
        if not rows:
            raise PermissionError("Supabase가 변경을 승인하지 않았습니다.")
        return self._profile(rows[0], user)

    def _visible_profiles(self, access_token: str | None, user: LoginUser) -> list[TeamProfile]:
        items = [self._profile(row, user) for row in self.repository.list_profiles(access_token or "")]
        if not user.is_admin and not any(item.can_edit for item in items):
            raise PermissionError("팀원만 들어올 수 있습니다.")
        return items

    @staticmethod
    def _require_user(access_token: str | None) -> LoginUser:
        session = GoogleLoginService().get_session(access_token)
        if not session.approved or not session.user:
            raise PermissionError("로그인이 필요합니다.")
        return session.user

    @staticmethod
    def _emails(row: dict) -> set[str]:
        # 명단의 이메일과 다른 계정으로 로그인하는 팀원은 login_email에 그 계정이 등록돼 있습니다.
        return {
            str(email).strip().lower() for email in ((row.get("users") or {}).get("email"), row["login_email"]) if email
        }

    @classmethod
    def _profile(cls, row: dict, user: LoginUser) -> TeamProfile:
        is_own = (user.email or "").strip().lower() in cls._emails(row)
        last_seen_at = row["last_seen_at"]
        is_present = bool(
            row["has_joined"]
            and last_seen_at
            and datetime.now(timezone.utc) - datetime.fromisoformat(last_seen_at) < AWAY_AFTER
        )
        return TeamProfile(
            user_id=str(row["user_id"]),
            seat_id=row["seat_id"],
            nickname=row["nickname"],
            color_key=row["color_key"],
            accessory_key=row["accessory_key"],
            role_key=row["role_key"],
            position_x=row["position_x"],
            position_y=row["position_y"],
            has_joined=is_present,
            is_checked_in=is_present and row["is_checked_in"],
            is_own=is_own,
            can_edit=user.is_admin or is_own,
        )
