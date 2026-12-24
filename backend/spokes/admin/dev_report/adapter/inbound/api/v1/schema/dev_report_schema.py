from typing import Literal

from pydantic import BaseModel, Field


class DevReportSettings(BaseModel):
    repository: str = Field(max_length=140, pattern=r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})/[A-Za-z0-9_-][A-Za-z0-9._-]{0,99}$")
    to_email: str = Field(max_length=254, pattern=r"^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$")
    is_enabled: bool


class DevReportLine(BaseModel):
    text: str
    url: str | None


class DevReportSection(BaseModel):
    """count는 실제 항목 수입니다. '없음' 같은 안내 문장은 세지 않습니다."""

    section_key: Literal["working", "broken", "next_step", "evidence"]
    title: str
    count: int
    lines: list[DevReportLine]


class DevReport(BaseModel):
    report_id: int
    report_date: str
    trigger_key: Literal["schedule", "manual"]
    status_key: Literal["running", "sent", "failed"]
    repository: str
    to_email: str
    message: str
    sections: list[DevReportSection]
    error_message: str | None
    created_at: str


class DevReportList(BaseModel):
    items: list[DevReport]


class DevReportScheduleResult(BaseModel):
    started: bool
