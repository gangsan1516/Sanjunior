from fastapi import APIRouter, HTTPException

from backend.spokes.workspace.seoul.domain.model.correlation_model import SeoulCorrelationModel
from backend.spokes.workspace.seoul.domain.model.heatmap_model import SeoulHeatmapModel
from backend.spokes.workspace.seoul.use_cases.service.analysis_service import AnalysisService

router = APIRouter()


@router.get("/seoul-correlation", response_model=SeoulCorrelationModel)
def get_seoul_correlation():
    """자치구 지표의 산점도 행렬(상관계수·회귀선·분포)을 반환합니다."""
    try:
        return AnalysisService().get_correlation()
    except (OSError, KeyError, ValueError) as error:
        print(f"[SEOUL CORRELATION] {error!r}", flush=True)
        raise HTTPException(status_code=500, detail="범죄 상관관계를 계산할 수 없습니다.") from error


@router.get("/seoul-heatmap", response_model=SeoulHeatmapModel)
def get_seoul_heatmap():
    """자치구 × 범죄 유형별 검거율·발생 지수 히트맵을 반환합니다."""
    try:
        return AnalysisService().get_heatmap()
    except (OSError, KeyError, ValueError) as error:
        print(f"[SEOUL HEATMAP] {error!r}", flush=True)
        raise HTTPException(status_code=500, detail="범죄 유형별 히트맵을 계산할 수 없습니다.") from error
