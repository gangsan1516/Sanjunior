import pandas as pd
from pydantic import BaseModel


class PopulationModel(BaseModel):
    """자치구 한 곳의 2025년 인구수입니다."""

    district: str
    population: int

    @classmethod
    def from_frame(cls, table: pd.DataFrame) -> list["PopulationModel"]:
        """합계를 뺀 자치구별 2025년 인구수만 추출합니다."""
        table = table[(table["통계연도"] == 2025) & (table["구명"] != "계")]
        if table.empty:
            raise ValueError("2025년 인구 자료가 없습니다.")
        return [
            cls(district=district, population=population)
            for district, population in table[["구명", "인구수"]].to_numpy()
        ]
