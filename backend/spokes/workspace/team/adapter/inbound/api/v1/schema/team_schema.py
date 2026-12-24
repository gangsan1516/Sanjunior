from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ColorKey = Literal["blue", "green", "purple", "orange", "pink", "yellow"]
AccessoryKey = Literal["none", "cap", "headphones", "ribbon", "crown", "glasses"]
RoleKey = Literal["publisher", "developer", "architect", "data_admin"]


class TeamProfileUpdate(BaseModel):

    model_config = ConfigDict(str_strip_whitespace=True)

    nickname: str = Field(min_length=1, max_length=10)
    color_key: ColorKey
    accessory_key: AccessoryKey
    role_key: RoleKey


class TeamPositionUpdate(BaseModel):
    """작업실 그림(가로 1800, 세로 1200) 안의 위치입니다."""

    position_x: int = Field(ge=0, le=1800)
    position_y: int = Field(ge=0, le=1200)


class TeamProfile(BaseModel):

    user_id: str
    seat_id: int
    nickname: str
    color_key: ColorKey
    accessory_key: AccessoryKey
    role_key: RoleKey | None
    position_x: int | None
    position_y: int | None
    has_joined: bool
    is_checked_in: bool
    is_own: bool
    can_edit: bool


class TeamProfileList(BaseModel):

    items: list[TeamProfile]
    meeting_active: bool


class TeamMembership(BaseModel):

    is_member: bool


class TeamMessageCreate(BaseModel):

    model_config = ConfigDict(str_strip_whitespace=True)

    message: str = Field(min_length=1, max_length=500)


class TeamMessage(BaseModel):

    message_id: int
    nickname: str
    color_key: ColorKey | None
    message: str
    created_at: str
    is_own: bool


class TeamMessageList(BaseModel):

    items: list[TeamMessage]


class TeamMeeting(BaseModel):

    is_active: bool
