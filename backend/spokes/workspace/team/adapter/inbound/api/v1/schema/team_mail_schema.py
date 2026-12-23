from pydantic import BaseModel


class TeamMailLogin(BaseModel):

    login_url: str


class TeamMailConnection(BaseModel):

    connected: bool


class TeamMailItem(BaseModel):

    mail_id: str
    from_name: str
    subject: str
    snippet: str
    received_at: str
    is_unread: bool


class TeamMailPage(BaseModel):
    """connected가 false이면 아직 메일을 연결하지 않았거나 연결이 만료된 상태입니다."""

    connected: bool
    items: list[TeamMailItem]
    next_page_token: str | None


class TeamMailDetail(BaseModel):

    mail_id: str
    from_name: str
    from_email: str
    subject: str
    received_at: str
    message: str
