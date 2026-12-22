from pydantic import BaseModel, Field

EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class MailAttachment(BaseModel):

    file_name: str = Field(min_length=1, max_length=200)
    content_base64: str = Field(min_length=1)


class MailRequest(BaseModel):

    reply_email: str = Field(max_length=254, pattern=EMAIL_PATTERN)
    message: str = Field(min_length=1, max_length=5000)
    attachments: list[MailAttachment] = Field(default_factory=list, max_length=3)


class MailResult(BaseModel):

    sent: bool
    mail_id: str


class WebhookResult(BaseModel):

    received: bool
    event_type: str


class InboxItem(BaseModel):

    mail_id: str
    reply_email: str
    subject: str
    created_at: str
    status: str


class InboxPage(BaseModel):

    total: int
    new_count: int
    page: int
    page_size: int
    items: list[InboxItem]


class InboxDetail(BaseModel):

    mail_id: str
    reply_email: str
    subject: str
    created_at: str
    message: str


class SentItem(BaseModel):

    mail_id: str
    to_email: str
    subject: str
    created_at: str
    status: str


class SentPage(BaseModel):

    total: int
    page: int
    page_size: int
    items: list[SentItem]


class SentDetail(BaseModel):

    mail_id: str
    to_email: str
    subject: str
    created_at: str
    message: str


class ContactItem(BaseModel):

    user_id: str
    name: str
    email: str
    team: str
    role: str


class ContactList(BaseModel):

    total: int
    items: list[ContactItem]


class ComposeRequest(BaseModel):

    to_email: str = Field(max_length=254, pattern=EMAIL_PATTERN)
    subject: str = Field(min_length=1, max_length=200)
    message: str = Field(min_length=1, max_length=10000)
