from uuid import UUID

from fastapi import APIRouter, Cookie, Header, HTTPException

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
from backend.spokes.workspace.team.use_cases.interactors.team_interactor import TeamInteractor

# 구글 로그인 토큰 쿠키는 /auth 경로에만 실리므로 팀 API도 /auth 아래에 둡니다.
router = APIRouter(prefix="/auth/team")


def _token(authorization: str | None, access_token: str | None) -> str | None:
    scheme, _, bearer = (authorization or "").partition(" ")
    return bearer.strip() if scheme.lower() == "bearer" and bearer.strip() else access_token


def _raise_http(error: Exception) -> None:
    if isinstance(error, PermissionError):
        raise HTTPException(status_code=403, detail=str(error))
    if isinstance(error, LookupError):
        raise HTTPException(status_code=404, detail=str(error))
    if isinstance(error, RuntimeError):
        raise HTTPException(status_code=500, detail=str(error))
    raise HTTPException(status_code=502, detail=str(error))


@router.get("/profiles", response_model=TeamProfileList)
def list_profiles(
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """팀원들의 방·닉네임·로봇·위치와 회의 상태를 돌려줍니다."""
    try:
        return TeamInteractor().list_profiles(_token(authorization, access_token))
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.get("/membership", response_model=TeamMembership)
def get_membership(
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """로그인한 사람이 팀원인지 알려 줍니다."""
    try:
        return TeamInteractor().get_membership(_token(authorization, access_token))
    except (LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.post("/profiles/{user_id}", response_model=TeamProfile)
def update_profile(
    user_id: UUID,
    request: TeamProfileUpdate,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """닉네임과 로봇 모양을 바꿉니다. 본인 것만, 관리자는 모두 바꿀 수 있습니다."""
    try:
        return TeamInteractor().update_profile(_token(authorization, access_token), str(user_id), request)
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.post("/profiles/{user_id}/position", response_model=TeamProfile)
def update_position(
    user_id: UUID,
    request: TeamPositionUpdate,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """로봇을 옮긴 위치를 저장합니다. 본인 것만, 관리자는 모두 옮길 수 있습니다."""
    try:
        return TeamInteractor().update_profile(_token(authorization, access_token), str(user_id), request)
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.post("/profiles/{user_id}/check-in", response_model=TeamProfile)
def check_in(
    user_id: UUID,
    request: TeamProfileUpdate,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """닉네임과 로봇 모양을 정하고 출근합니다."""
    try:
        return TeamInteractor().check_in(_token(authorization, access_token), str(user_id), request)
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.post("/profiles/{user_id}/check-out", response_model=TeamProfile)
def check_out(
    user_id: UUID,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """퇴근합니다."""
    try:
        return TeamInteractor().check_out(_token(authorization, access_token), str(user_id))
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.post("/meeting", response_model=TeamMeeting)
def update_meeting(
    request: TeamMeeting,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """회의를 시작하거나 끝냅니다."""
    try:
        return TeamInteractor().update_meeting(_token(authorization, access_token), request)
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.get("/messages", response_model=TeamMessageList)
def list_messages(
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """방금 오간 팀 채팅을 돌려줍니다."""
    try:
        return TeamInteractor().list_messages(_token(authorization, access_token))
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)


@router.post("/messages", response_model=TeamMessage)
def add_message(
    request: TeamMessageCreate,
    authorization: str | None = Header(default=None),
    access_token: str | None = Cookie(default=None),
):
    """팀 채팅에 메시지를 보냅니다."""
    try:
        return TeamInteractor().add_message(_token(authorization, access_token), request)
    except (PermissionError, LookupError, RuntimeError, ConnectionError) as error:
        _raise_http(error)
