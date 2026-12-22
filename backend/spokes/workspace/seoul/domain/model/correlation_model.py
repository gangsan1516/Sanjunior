from pydantic import BaseModel


class HistogramBinModel(BaseModel):
    """대각선 히스토그램의 막대 하나입니다."""

    start: float
    end: float
    count: int


class CorrelationVariableModel(BaseModel):
    """산점도 행렬의 축 하나입니다. values는 districts와 같은 순서의 지수(0~1)입니다."""

    key: str
    label: str
    values: list[float]
    bins: list[HistogramBinModel]


class BandPointModel(BaseModel):
    """회귀선 95% 신뢰구간의 한 점입니다."""

    x: float
    lower: float
    upper: float


class CorrelationPairModel(BaseModel):
    """두 축의 피어슨 상관계수와 회귀선입니다."""

    x_key: str
    y_key: str
    r: float
    slope: float
    intercept: float
    band: list[BandPointModel]


class CorrelationGroupModel(BaseModel):
    """화면의 버튼 하나에 해당하는 산점도 행렬입니다."""

    key: str
    title: str
    description: str
    districts: list[str]
    variables: list[CorrelationVariableModel]
    pairs: list[CorrelationPairModel]


class SeoulCorrelationModel(BaseModel):
    groups: list[CorrelationGroupModel]
