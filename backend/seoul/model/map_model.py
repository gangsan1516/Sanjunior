from pydantic import BaseModel


class DistrictMapModel(BaseModel):
    """지도에 그릴 자치구 한 곳의 경계, 지표, 대표 경찰서 위치입니다."""

    district: str
    cctv_count: int
    occurrence_count: int
    # 2021년 범죄를 2021년 인구로 나눈 인구 1만 명당 발생 건수입니다.
    occurrence_per_10k: float
    arrest_count: int
    population: int
    station_name: str
    station_latitude: float
    station_longitude: float
    # 경계 좌표 [경도, 위도] 목록입니다.
    boundary: list[tuple[float, float]]


class SeoulMapModel(BaseModel):
    """서울시 자치구별 CCTV·범죄 지도 데이터입니다."""

    district_count: int
    total_cctv: int
    total_occurrence: int
    total_population: int
    districts: list[DistrictMapModel]
