from fastapi import APIRouter, HTTPException

from backend.spokes.workspace.seoul.domain.model.population_model import PopulationModel
from backend.spokes.workspace.seoul.use_cases.service.population import PopulationService

router = APIRouter(prefix="/population")


@router.get("", response_model=list[PopulationModel])
def get_district_populations():
    """자치구별 2025년 인구수를 반환합니다."""
    try:
        return PopulationService().list_district_populations()
    except (OSError, KeyError, ValueError) as error:
        print(f"[POPULATION] {error!r}", flush=True)
        raise HTTPException(status_code=500, detail="인구 데이터를 읽을 수 없습니다.") from error
