from pydantic import BaseModel, Field


class AuthModel:

    def __init__(self):
        pass


class LoginRequest(BaseModel):

    email: str
    password: str


class PasswordChangeRequest(BaseModel):

    current_password: str = Field(min_length=1, max_length=200)
    new_password: str = Field(max_length=200)


class PasswordChangeResult(BaseModel):

    changed: bool


class AuthUser(BaseModel):

    id: str
    email: str | None
    is_admin: bool


class LoginResult(BaseModel):

    approved: bool
    access_token: str
    user: AuthUser


class SessionResult(BaseModel):

    approved: bool
    user: AuthUser
