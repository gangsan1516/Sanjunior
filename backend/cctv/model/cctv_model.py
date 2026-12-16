from pydantic import BaseModel


class DistrictCctv(BaseModel):
    """서울시 자치구 한 곳의 CCTV 설치 현황입니다. 값은 원본 CSV 그대로입니다."""

    district: str
    total: int
    installed_until_2013: int
    installed_2014: int
    installed_2015: int
    installed_2016: int


class PeriodProfile(BaseModel):
    """한 기간의 설치 수량 통계입니다."""

    period: str
    missing_count: int
    min: int
    median: float
    mean: float
    max: int
    std: float
    # 자치구 값을 직접 더한 합계와 원본 파일에 적힌 합계입니다.
    computed_total: int
    reported_total: int | None
    is_total_matched: bool


class CountDecrease(BaseModel):
    """누적 수량이 직전 기간보다 줄어든 구간입니다."""

    district: str
    previous_period: str
    period: str
    previous_count: int
    count: int


class DistrictGrowth(BaseModel):
    """자치구 한 곳의 첫 기간 대비 최신 기간 증가율(%)입니다."""

    district: str
    first_count: int | None
    latest_count: int | None
    growth_rate: float | None


class CctvProfile(BaseModel):
    """범죄예방 수사용 CCTV 프로파일링 결과입니다. 프론트엔드 CctvProfile 타입과 동일합니다."""

    file_name: str
    title: str
    notes: list[str]
    row_count: int
    column_count: int
    missing_count: int
    duplicate_district_count: int
    first_period: str
    latest_period: str
    columns: list[PeriodProfile]
    decreases: list[CountDecrease]
    # 최신 설치 수량이 많은 순서입니다.
    districts: list[DistrictGrowth]
