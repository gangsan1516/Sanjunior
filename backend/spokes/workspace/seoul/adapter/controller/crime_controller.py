from fastapi import APIRouter, HTTPException

from backend.spokes.workspace.seoul.domain.model.crime_model import CrimeModel
from backend.spokes.workspace.seoul.use_cases.service.crime_service import CrimeService

router = APIRouter(prefix="/crime")


@router.get("", response_model=list[CrimeModel])
def get_district_profiles():
    """연도·구별 5대 범죄 합계와 발생율, 검거율을 반환합니다."""
    try:
        return CrimeService().list_district_profiles()
    except (OSError, KeyError, ValueError) as error:
        print(f"[CRIME] {error!r}", flush=True)
        raise HTTPException(status_code=500, detail="범죄 데이터를 읽을 수 없습니다.") from error
