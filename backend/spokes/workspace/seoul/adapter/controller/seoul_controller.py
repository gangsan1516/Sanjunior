from fastapi import APIRouter, HTTPException

from backend.spokes.workspace.seoul.domain.model.allocation_result import AllocationResult
from backend.spokes.workspace.seoul.domain.model.allocation_session import AllocationSession
from backend.spokes.workspace.seoul.use_cases.service.seoul_service import SeoulService

router = APIRouter(prefix="/seoul")


@router.post("/allocation", response_model=AllocationResult)
def create_allocation(session: AllocationSession):
    """시뮬레이션 설정 값을 받아 검거율을 최대로 높이는 구별 CCTV 배분을 반환합니다."""
    try:
        return SeoulService().optimize_arrest_rate(session)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except (OSError, KeyError) as error:
        print(f"[SEOUL ALLOCATION] {error!r}", flush=True)
        raise HTTPException(status_code=500, detail="CCTV 배분을 계산할 수 없습니다.") from error
