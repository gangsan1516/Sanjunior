import json
from pathlib import Path

import pandas as pd

from backend.spokes.workspace.seoul.domain.model.map_model import DistrictMapModel, SeoulMapModel

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
MERGED_PATH = DATA_DIR / "derived.data" / "_merged.csv"
STATION_PATH = DATA_DIR / "police_station.csv"
BOUNDARY_PATH = DATA_DIR / "geo_data" / "seoul.json"


class MapService:
    def get_map(self) -> SeoulMapModel:
        """병합 지표, 경찰서 위치, 자치구 경계를 자치구 이름으로 묶어 지도 데이터로 반환합니다."""
        merged = pd.read_csv(MERGED_PATH, encoding="utf-8-sig").set_index("구분")
        stations = pd.read_csv(STATION_PATH, encoding="utf-8-sig").set_index("구")
        features = json.loads(BOUNDARY_PATH.read_text(encoding="utf-8"))["features"]
        boundaries = {
            feature["properties"]["name"]: feature["geometry"]["coordinates"][0]
            for feature in features
        }
        if set(merged.index) != set(boundaries) or not set(merged.index) <= set(stations.index):
            raise ValueError("지표, 경찰서, 경계 자료의 자치구가 서로 맞지 않습니다.")

        districts = [
            DistrictMapModel(
                district=district,
                cctv_count=row["CCTV개수(2025)"],
                occurrence_count=row["범죄발생건수(2021)"],
                occurrence_per_10k=row["인구1만명당범죄(2021)"],
                arrest_count=row["검거건수(2021)"],
                population=row["인구수(2025)"],
                station_name=stations.loc[district, "경찰서"],
                station_latitude=stations.loc[district, "위도"],
                station_longitude=stations.loc[district, "경도"],
                boundary=boundaries[district],
            )
            for district, row in merged.iterrows()
        ]
        return SeoulMapModel(
            district_count=len(districts),
            total_cctv=sum(item.cctv_count for item in districts),
            total_occurrence=sum(item.occurrence_count for item in districts),
            total_population=sum(item.population for item in districts),
            districts=districts,
        )
