import pandas as pd
from pydantic import BaseModel


class CctvModel(BaseModel):
    """자치구 한 곳의 2025년 CCTV 개수입니다."""

    district: str
    cctv_count: int

    @classmethod
    def from_rows(cls, rows: list[dict[str, str]]) -> list["CctvModel"]:
        """엑셀 행에서 합계를 뺀 자치구별 2025년 CCTV 개수만 추출합니다.""" 
        table = pd.DataFrame(rows)
        # '구분'이 있는 행을 컬럼명으로 씁니다.
        header_index = table.index[table.eq("구분").any(axis=1)][0]
        table.columns = table.loc[header_index]
        table = table.loc[header_index + 1:, ["구분", "2025년"]]
        # 구 이름이 없는 주석 행과 합계 행은 제외합니다.
        table = table[table["구분"].notna() & (table["구분"] != "계")]
        return [cls(district=district, cctv_count=count) for district, count in table.to_numpy()]


class CctvPopulationModel(CctvModel):
    """자치구 한 곳의 2025년 CCTV 개수와 인구수입니다."""

    population: int
    # 인구 1만 명당 CCTV 개수입니다.
    cctv_per_10k: float
