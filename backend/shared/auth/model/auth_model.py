from pydantic import BaseModel


class AuthModel:

    def __init__(self):
        pass


class LoginRequest(BaseModel):

    email: str
    password: str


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
