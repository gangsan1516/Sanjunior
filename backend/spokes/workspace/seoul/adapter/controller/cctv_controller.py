from fastapi import APIRouter, HTTPException

from backend.spokes.workspace.seoul.domain.model.cctv_model import CctvPopulationModel
from backend.spokes.workspace.seoul.use_cases.service.cctv_service import CctvService
from backend.spokes.workspace.seoul.use_cases.service.xlsx_reader import XlsxFormatError

router = APIRouter(prefix="/cctv")


@router.get("", response_model=list[CctvPopulationModel])
def get_district_densities():
    """자치구별 2025년 CCTV 개수, 인구수, 인구 1만 명당 CCTV 개수를 반환합니다."""
    try:
        return CctvService().list_district_densities()
    except (OSError, XlsxFormatError, LookupError, ValueError) as error:
        print(f"[CCTV] {error!r}", flush=True)
        raise HTTPException(status_code=500, detail="CCTV 데이터를 읽을 수 없습니다.") from error
