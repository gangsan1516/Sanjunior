from typing import Literal

from pydantic import BaseModel, Field


class PredictRequest(BaseModel):
    """생존 예측 화면의 입력값입니다. 프론트엔드 TitanicPredictRequest 타입과 동일합니다."""

    gender: Literal["male", "female"]
    age: float = Field(ge=0, le=100, allow_inf_nan=False)
    pclass: Literal[1, 2, 3]


class PredictResult(BaseModel):
    """생존 예측 결과입니다. 프론트엔드 TitanicPredictResult 타입과 동일합니다."""

    # 1이면 생존, 0이면 사망입니다.
    survived: Literal[0, 1]
