from pathlib import Path

import pandas as pd

from backend.spokes.workspace.seoul.domain.model.population_model import PopulationModel

POPULATION_PATH = Path(__file__).resolve().parents[1] / "data" / "population.csv"


class PopulationService:
    def __init__(self):
        pass

    def list_district_populations(self) -> list[PopulationModel]:
        """population.csv에서 자치구별 2025년 인구수를 원본 순서대로 반환합니다."""
        # 두 번째 줄은 영문 컬럼명이라 제외합니다.
        return PopulationModel.from_frame(pd.read_csv(POPULATION_PATH, skiprows=[1]))
