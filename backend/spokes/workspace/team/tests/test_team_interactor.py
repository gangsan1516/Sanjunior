import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from pydantic import ValidationError

from backend.shared.login.model.google_login_model import LoginSession, LoginUser
from backend.spokes.workspace.team.adapter.inbound.api.v1.schema.team_schema import (
    TeamMeeting,
    TeamMessageCreate,
    TeamPositionUpdate,
    TeamProfileUpdate,
)
from backend.spokes.workspace.team.adapter.outbound.repository.memory_team_message_repository import (
    MemoryTeamMessageRepository,
)
from backend.spokes.workspace.team.use_cases.interactors.team_interactor import TeamInteractor
from backend.spokes.workspace.team.use_cases.ports.team_repository_port import TeamRepositoryPort

SESSION = "backend.spokes.workspace.team.use_cases.interactors.team_interactor.GoogleLoginService.get_session"


class FakeTeamRepository(TeamRepositoryPort):

    def __init__(self):
        self.is_active = False
        self.rows = [
            {"user_id": key, "seat_id": seat, "nickname": key, "color_key": "blue", "accessory_key": "none", "role_key": None,
             "position_x": None, "position_y": None, "has_joined": True, "is_checked_in": False, "login_email": None,
             "last_seen_at": datetime.now(timezone.utc).isoformat(),
             "users": {"email": f"{key}@example.com"}}
            for seat, key in enumerate(("a", "b"), start=1)
        ]

    def list_profiles(self, access_token: str) -> list[dict]:
        return self.rows

    def update_profile(self, access_token: str, user_id: str, values: dict) -> list[dict]:
        row = next(row for row in self.rows if row["user_id"] == user_id)
        row.update(values)
        return [row]

    def get_meeting(self, access_token: str) -> list[dict]:
        return [{"is_active": self.is_active}]

    def update_meeting(self, access_token: str, is_active: bool) -> list[dict]:
        self.is_active = is_active
        return self.get_meeting(access_token)


class TestTeamInteractor(unittest.TestCase):

    def setUp(self):
        MemoryTeamMessageRepository._rows.clear()
        self.addCleanup(MemoryTeamMessageRepository._rows.clear)
        self.interactor = TeamInteractor(FakeTeamRepository())
        self.change = TeamProfileUpdate(nickname=" 새이름 ", color_key="pink", accessory_key="crown", role_key="architect")

    def login(self, email: str | None, is_admin: bool = False):
        user = LoginUser(id="1", email=email, name=None, is_admin=is_admin) if email else None
        patcher = patch(SESSION, return_value=LoginSession(approved=user is not None, user=user))
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_member_edits_only_own_profile(self):
        self.login("A@example.com")
        self.assertEqual([item.can_edit for item in self.interactor.list_profiles("t").items], [True, False])
        self.assertEqual(self.interactor.update_profile("t", "a", self.change).nickname, "새이름")
        with self.assertRaises(PermissionError):
            self.interactor.update_profile("t", "b", self.change)

    def test_members_and_admin_chat_without_exposing_email(self):
        for email, is_admin in (("a@example.com", False), ("boss@example.com", True), ("b@example.com", False)):
            self.login(email, is_admin)
            self.assertTrue(self.interactor.add_message("t", TeamMessageCreate(message=f" {email[0]} ")).is_own)
        items = self.interactor.list_messages("t").items
        self.assertEqual(
            [(item.nickname, item.message, item.is_own) for item in items],
            [("a", "a", False), ("관리자", "b", False), ("b", "b", True)],
        )
        self.assertNotIn("@", str([item.model_dump() for item in items]))

    def test_messages_reach_other_requests_and_then_disappear(self):
        self.login("a@example.com")
        first, second = (self.interactor.add_message("t", TeamMessageCreate(message=text)) for text in ("하나", "둘"))
        self.assertLess(first.message_id, second.message_id)
        self.login("b@example.com")
        other = TeamInteractor(FakeTeamRepository())
        self.assertEqual([item.message for item in other.list_messages("t").items], ["하나", "둘"])
        old = datetime.now(timezone.utc) - timedelta(minutes=11)
        MemoryTeamMessageRepository._rows[0]["created_at"] = old.isoformat()
        self.assertEqual([item.message for item in other.list_messages("t").items], ["둘"])

    def test_outsider_cannot_chat(self):
        self.login("other@example.com")
        with self.assertRaises(PermissionError):
            self.interactor.list_messages("t")
        with self.assertRaises(PermissionError):
            self.interactor.add_message("t", TeamMessageCreate(message="안녕"))
        self.assertEqual(self.interactor.messages.list_messages(), [])
        for message in ("   ", "가" * 501):
            with self.assertRaises(ValidationError):
                TeamMessageCreate(message=message)

    def test_admin_edits_everyone(self):
        self.login("boss@example.com", is_admin=True)
        self.assertEqual(self.interactor.update_profile("t", "b", self.change).color_key, "pink")
        with self.assertRaises(LookupError):
            self.interactor.update_profile("t", "none", self.change)

    def test_character_appears_on_login_and_disappears_on_logout(self):
        for row in self.interactor.repository.rows:
            row.update(has_joined=False, is_checked_in=True)
        self.login("boss@example.com", is_admin=True)
        items = self.interactor.list_profiles("t").items
        self.assertEqual([(item.has_joined, item.is_checked_in) for item in items], [(False, False)] * 2)
        self.assertFalse(self.interactor.get_membership("t").is_member)
        self.login("a@example.com")
        self.assertTrue(self.interactor.get_membership("t").is_member)
        self.assertEqual([item.has_joined for item in self.interactor.list_profiles("t").items], [True, False])
        self.interactor.check_in("t", "a", self.change)
        self.interactor.leave("t")
        gone = self.interactor.list_profiles("t").items[0]
        self.assertEqual((gone.has_joined, gone.is_checked_in, gone.nickname), (False, False, "새이름"))
        self.assertTrue(self.interactor.get_membership("t").is_member)
        back = self.interactor.list_profiles("t").items[0]
        self.assertEqual((back.has_joined, back.is_checked_in, back.role_key), (True, False, "architect"))
        self.login("other@example.com")
        self.assertFalse(self.interactor.get_membership("t").is_member)

    def test_character_disappears_when_window_is_closed(self):
        self.login("a@example.com")
        self.interactor.check_in("t", "a", self.change)
        row = self.interactor.repository.rows[0]
        row["last_seen_at"] = (datetime.now(timezone.utc) - timedelta(minutes=4)).isoformat()
        self.interactor.get_membership("t")
        self.assertTrue(self.interactor.list_profiles("t").items[0].is_checked_in)
        row["last_seen_at"] = (datetime.now(timezone.utc) - timedelta(minutes=6)).isoformat()
        gone = self.interactor.list_profiles("t").items[0]
        self.assertEqual((gone.has_joined, gone.is_checked_in), (False, False))
        self.interactor.get_membership("t")
        back = self.interactor.list_profiles("t").items[0]
        self.assertEqual((back.has_joined, back.is_checked_in, back.nickname), (True, False, "새이름"))

    def test_member_can_use_registered_login_email(self):
        self.interactor.repository.rows[1]["login_email"] = "b.personal@example.com"
        self.login("B.Personal@example.com")
        self.assertEqual([item.is_own for item in self.interactor.list_profiles("t").items], [False, True])

    def test_member_starts_meeting_but_outsider_cannot(self):
        self.login("a@example.com")
        self.assertFalse(self.interactor.list_profiles("t").meeting_active)
        self.interactor.update_meeting("t", TeamMeeting(is_active=True))
        self.assertTrue(self.interactor.list_profiles("t").meeting_active)
        self.login("other@example.com")
        with self.assertRaises(PermissionError):
            self.interactor.update_meeting("t", TeamMeeting(is_active=False))

    def test_outsider_and_guest_are_rejected(self):
        self.login("other@example.com")
        with self.assertRaises(PermissionError):
            self.interactor.list_profiles("t")
        self.login(None)
        with self.assertRaises(PermissionError):
            self.interactor.list_profiles(None)

    def test_invalid_values_are_rejected(self):
        for nickname, color_key in (("  ", "blue"), ("가" * 11, "blue"), ("이름", "rainbow")):
            with self.assertRaises(ValidationError):
                TeamProfileUpdate(nickname=nickname, color_key=color_key, accessory_key="none", role_key="developer")
        for role_key in (None, "boss"):
            with self.assertRaises(ValidationError):
                TeamProfileUpdate(nickname="이름", color_key="blue", accessory_key="none", role_key=role_key)
        with self.assertRaises(ValidationError):
            TeamPositionUpdate(position_x=1801, position_y=0)

    def test_member_moves_only_own_robot(self):
        self.login("a@example.com")
        move = TeamPositionUpdate(position_x=900, position_y=1000)
        moved = self.interactor.update_profile("t", "a", move)
        self.assertEqual((moved.position_x, moved.position_y, moved.nickname), (900, 1000, "a"))
        with self.assertRaises(PermissionError):
            self.interactor.update_profile("t", "b", move)

    def test_member_checks_in_and_out_only_self(self):
        self.login("a@example.com")
        self.assertEqual([item.is_own for item in self.interactor.list_profiles("t").items], [True, False])
        arrived = self.interactor.check_in("t", "a", self.change)
        self.assertEqual((arrived.is_checked_in, arrived.nickname, arrived.role_key), (True, "새이름", "architect"))
        self.interactor.update_profile("t", "a", TeamPositionUpdate(position_x=900, position_y=900))
        left = self.interactor.check_out("t", "a")
        self.assertEqual((left.is_checked_in, left.nickname, left.position_x), (False, "새이름", None))
        with self.assertRaises(PermissionError):
            self.interactor.check_in("t", "b", self.change)
        with self.assertRaises(PermissionError):
            self.interactor.check_out("t", "b")


if __name__ == "__main__":
    unittest.main()
