from pydantic import BaseModel, ConfigDict, Field

EMAIL_PATTERN = r"^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$"
MAIL_ID_PATTERN = r"^[0-9A-Za-z]+$"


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
    reply_email: str
    subject: str
    received_at: str
    message: str


class TeamMailSend(BaseModel):
    """reply_mail_id가 있으면 그 메일에 대한 답장으로 보냅니다."""

    model_config = ConfigDict(str_strip_whitespace=True)

    to_email: str = Field(max_length=254, pattern=EMAIL_PATTERN)
    subject: str = Field(min_length=1, max_length=200, pattern=r"^[^\r\n]+$")
    message: str = Field(min_length=1, max_length=10000)
    reply_mail_id: str | None = Field(default=None, max_length=64, pattern=MAIL_ID_PATTERN)


class TeamMailResult(BaseModel):

    sent: bool
