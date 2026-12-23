from pathlib import Path

from backend.spokes.workspace.seoul.domain.model.cctv_model import CctvModel, CctvPopulationModel
from backend.spokes.workspace.seoul.use_cases.service.population import PopulationService
from backend.spokes.workspace.seoul.use_cases.service.xlsx_reader import read_first_sheet

CCTV_PATH = Path(__file__).resolve().parents[2] / "data" / "cctv.xlsx"


class CctvService:
    def __init__(self):
        pass

    def list_district_counts(self) -> list[CctvModel]:
        """cctv.xlsx에서 자치구별 2025년 CCTV 개수를 원본 순서대로 반환합니다."""
        return CctvModel.from_rows(read_first_sheet(CCTV_PATH))

    def list_district_densities(self) -> list[CctvPopulationModel]:
        """자치구별 CCTV 개수에 인구수를 붙여 인구 1만 명당 CCTV 개수를 계산합니다."""
        populations = {
            item.district: item.population
            for item in PopulationService().list_district_populations()
        }
        return [
            CctvPopulationModel(
                district=item.district,
                cctv_count=item.cctv_count,
                population=populations[item.district],
                cctv_per_10k=round(item.cctv_count / populations[item.district] * 10_000, 1),
            )
            for item in self.list_district_counts()
        ]
