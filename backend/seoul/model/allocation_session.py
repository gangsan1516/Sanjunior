from typing import Literal

from pydantic import BaseModel, Field


class AllocationSession(BaseModel):
    """시뮬레이션 설정에서 전송 버튼을 누를 때 보내는 값입니다."""

    year: int = Field(ge=2026, le=2035)
    total_cctv: int = Field(gt=0, le=10000)
    minimum_per_district: int = Field(ge=0)
    maximum_per_district: int = Field(gt=0)
    strategy: Literal["equal", "proportional", "weighted", "greedy", "integer_programming", "genetic"]
