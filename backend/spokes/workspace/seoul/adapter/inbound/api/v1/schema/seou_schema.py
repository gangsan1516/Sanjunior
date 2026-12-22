from pydantic import BaseModel

from math import integer

from pyparsing import Literal

from backend.spokes.workspace.titanic.domain.entities.feature_summary import ProcessingMethod


class DerivedFeature(BaseModel):
    """passenger 인코딩으로 만드는 파생 피처입니다. 프론트엔드 TitanicDerivedFeature 타입과 동일합니다."""

    feature: str
    data_type: Literal["integer", "float", "string"]
    scale: Literal["nominal", "ordinal", "interval", "ratio"]
    
class FeatureSummary(BaseModel):

    """피처 엔지니어링 화면의 피처 한 개 요약입니다. 프론트엔드 TitanicFeature 타입과 동일합니다."""

    feature: str
    data_type: Literal["integer", "float", "string"]
    scale: Literal["nominal", "ordinal", "interval", "ratio"]
    missing_count: int
    missing_rate: float
    # 비율 척도(수치형)만 IQR로 계산하고, 그 외 척도는 None입니다.
    outlier_count: int | None
    # 정답 컬럼(survived)이면 True입니다. 선택·처리 대상이 아닙니다.
    is_target: bool
    # 결측치를 남기지 않도록 추천하는 기본 처리 방법입니다.
    default_processing: ProcessingMethod

class Passenger(BaseModel):
    """CSV 승객 한 명의 원본 데이터입니다. 결측치는 None이며 프론트엔드 TitanicPassenger 타입과 동일합니다."""

    passenger_id: int
    # test.csv에는 정답이 없어 None입니다.
    survived: int | None
    pclass: int
    name: str
    gender: str
    age: float | None
    sib_sp: int
    parch: int
    ticket: str
    fare: float | None
    cabin: str | None
    embarked: str | None
