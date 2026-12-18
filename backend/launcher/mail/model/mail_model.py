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
