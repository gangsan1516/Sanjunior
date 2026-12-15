from typing import Any, Literal

from pydantic import BaseModel, Field

FeatureName = Literal[
    "passenger_id", "pclass", "name", "gender", "age", "sib_sp",
    "parch", "ticket", "fare", "cabin", "embarked",
]
ProcessingMethod = Literal[
    "keep", "fill_median", "fill_mode", "binning", "label_encoding",
    "one_hot_encoding", "standard_scaling", "remove_outliers", "drop",
]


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


class DerivedFeature(BaseModel):
    """passenger 인코딩으로 만드는 파생 피처입니다. 프론트엔드 TitanicDerivedFeature 타입과 동일합니다."""

    feature: str
    data_type: Literal["integer", "float", "string"]
    scale: Literal["nominal", "ordinal", "interval", "ratio"]


class FeatureProcessing(BaseModel):
    feature: FeatureName
    processing: ProcessingMethod


class PreprocessRequest(BaseModel):
    """전처리 적용 요청입니다. 사용(체크)한 원본 피처만 담습니다."""

    features: list[FeatureProcessing] = Field(min_length=1)


class PreprocessResult(BaseModel):
    """전처리 적용 결과 요약과 상위 5행 미리보기입니다. 프론트엔드 TitanicPreprocessResult 타입과 동일합니다."""

    row_count: int
    column_count: int
    missing_count: int
    columns: list[str]
    preview_rows: list[dict[str, Any]]
