from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class SajuRequest(BaseModel):
    birthDate: date
    calendar: Literal["solar", "lunar"]
    birthTime: str | None = Field(default=None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    gender: Literal["female", "male"]
