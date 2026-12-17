from pydantic import BaseModel


class LoginUser(BaseModel):
    id: str
    email: str | None
    name: str | None
    is_admin: bool


class LoginSession(BaseModel):
    """로그인한 적이 없으면 approved는 False, user는 None입니다."""

    approved: bool
    user: LoginUser | None
