from fastapi import APIRouter, HTTPException

from backend.spokes.workspace.seoul.domain.model.map_model import SeoulMapModel
from backend.spokes.workspace.seoul.use_cases.service.map_service import MapService

router = APIRouter(prefix="/seoul-map")


@router.get("", response_model=SeoulMapModel)
def get_seoul_map():
    """자치구별 CCTV·범죄·인구 지도를 반환합니다."""
    try:
        return MapService().get_map()
    except (OSError, KeyError, ValueError) as error:
        print(f"[SEOUL MAP] {error!r}", flush=True)
        raise HTTPException(status_code=500, detail="서울 지도를 읽을 수 없습니다.") from error
