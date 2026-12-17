import pandas as pd
from pydantic import BaseModel

COUNTS = ["occurrence_count", "arrest_count"]


class CrimeModel(BaseModel):
    """한 해, 한 자치구의 5대 범죄를 합친 프로파일링 결과입니다."""

    year: int
    district: str
    occurrence_count: int
    arrest_count: int
    population: int
    # 인구 10만 명당 발생 건수입니다.
    occurrence_rate: float
    # 발생 대비 검거 비율(%)입니다. 이전에 발생한 사건의 검거가 포함되면 100을 넘을 수 있습니다.
    arrest_rate: float
    # 합계에서 제외한 빈 값의 개수입니다.
    missing_count: int

    @classmethod
    def from_frames(cls, crime: pd.DataFrame, population: pd.DataFrame) -> list["CrimeModel"]:
        """범죄 5종을 연도·구별로 묶어 발생율과 검거율을 계산합니다."""
        crime = crime.set_axis(["year", "district", "crime_type", *COUNTS], axis=1)
        crime["missing_count"] = crime[COUNTS].isna().sum(axis=1)
        groups = crime.groupby(["year", "district"], sort=False)
        if groups["crime_type"].agg(["size", "nunique"]).ne(5).any(axis=None):
            raise ValueError("연도·구별 범죄 자료가 5종이 아닙니다.")

        population = population.rename(
            columns={"통계연도": "year", "구명": "district", "인구수": "population"}
        )[["year", "district", "population"]]
        table = groups[[*COUNTS, "missing_count"]].sum().reset_index()
        table = table.merge(population, on=["year", "district"], how="left")
        table["occurrence_rate"] = (table["occurrence_count"] / table["population"] * 100_000).round(1)
        table["arrest_rate"] = (table["arrest_count"] / table["occurrence_count"] * 100).round(1)
        return [cls(**row) for row in table.to_dict("records")]
