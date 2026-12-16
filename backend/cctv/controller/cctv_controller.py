from fastapi import APIRouter, HTTPException

from cctv.model.cctv_model import CctvProfile, DistrictCctv
from cctv.service.cctv_service import CctvDataError, CctvService

router = APIRouter(prefix="/cctv")


@router.get("", response_model=list[DistrictCctv])
def get_districts():
    """서울시 자치구별 CCTV 설치 현황을 반환합니다."""
    try:
        return CctvService().list_districts()
    except CctvDataError as error:
        raise HTTPException(status_code=500, detail=str(error))


@router.get("/profile", response_model=CctvProfile)
def get_profile():
    """범죄예방 수사용 CCTV 엑셀 파일의 프로파일링 결과를 반환합니다."""
    try:
        return CctvService().profile_crime_prevention()
    except CctvDataError as error:
        raise HTTPException(status_code=500, detail=str(error))
