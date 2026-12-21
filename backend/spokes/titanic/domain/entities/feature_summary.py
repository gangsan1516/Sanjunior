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
