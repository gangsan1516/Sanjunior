from fastapi import APIRouter, HTTPException, Query, Request

from backend.spokes.launcher.feature.model.feature_model import FeatureFileInfo, FeatureFilePreview, FeatureUploadResult
from backend.spokes.launcher.feature.service.feature_service import FeatureService

router = APIRouter(prefix="/feature")

@router.get("")
def feature():
    return {"message": "feature engineering page."}


@router.get("/files", response_model=list[FeatureFileInfo])
def get_files():
    """data 폴더에 저장된 파일 목록을 반환합니다."""
    return FeatureService().list_files()


@router.get("/preview", response_model=FeatureFilePreview)
def get_preview(file_name: str = Query(min_length=1, max_length=255)):
    """저장된 CSV·XLSX 파일의 앞부분을 반환합니다."""
    try:
        return FeatureService().preview_file(file_name)
    except FileNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.post("/upload", response_model=FeatureUploadResult)
async def upload_file(request: Request, file_name: str = Query(min_length=1, max_length=200)):
    """요청 본문으로 받은 CSV·엑셀(xls, xlsx) 파일을 저장합니다. 파일명은 file_name 쿼리로 받습니다."""
    content = await request.body()
    try:
        return FeatureService().save_file(file_name, content)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
