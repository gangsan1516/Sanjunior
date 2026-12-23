from pathlib import Path

import pandas as pd

from backend.spokes.workspace.seoul.domain.model.crime_model import CrimeModel

DATA_DIR = Path(__file__).resolve().parents[2] / "data"


class CrimeService:
    def __init__(self):
        pass

    def list_district_profiles(self) -> list[CrimeModel]:
        """연도·구별 5대 범죄 합계와 발생율, 검거율을 원본 순서대로 반환합니다."""
        # 두 번째 줄은 영문 컬럼명이라 제외합니다.
        crime = pd.read_csv(DATA_DIR / "crime.csv", skiprows=[1])
        population = pd.read_csv(DATA_DIR / "population.csv", skiprows=[1])
        return CrimeModel.from_frames(crime, population)
