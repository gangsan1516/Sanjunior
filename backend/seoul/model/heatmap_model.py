from pydantic import BaseModel


class HeatmapRowModel(BaseModel):
    """히트맵의 한 줄(자치구)입니다. values는 crime_types와 같은 순서이며, 계산할 수 없으면 None입니다."""

    district: str
    values: list[float | None]


class HeatmapGroupModel(BaseModel):
    """화면의 버튼 하나에 해당하는 히트맵입니다."""

    key: str
    title: str
    description: str
    legend_label: str
    color_max: float
    crime_types: list[str]
    rows: list[HeatmapRowModel]


class SeoulHeatmapModel(BaseModel):
    groups: list[HeatmapGroupModel]
