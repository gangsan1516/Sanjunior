from pydantic import BaseModel


class DistrictAllocation(BaseModel):
    """자치구 한 곳의 배분 결과입니다."""

    district: str
    allocated_cctv: int
    current_cctv: int
    arrest_rate: float
    expected_arrest_rate: float


class AllocationResult(BaseModel):
    """예상 검거율을 최대로 높이는 구별 배분 결과입니다. allocations는 배분 대수가 많은 순서입니다.

    arrest_effect는 검거율(%)을 ln(인구 1천 명당 CCTV)에 회귀한 기울기입니다.
    """

    year: int
    total_cctv: int
    minimum_per_district: int
    maximum_per_district: int
    strategy: str
    objective: str
    arrest_effect: float
    current_arrest_rate: float
    expected_arrest_rate: float
    allocations: list[DistrictAllocation]
