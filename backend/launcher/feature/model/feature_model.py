from pydantic import BaseModel


class FeatureModel:
    def __init__(self):
     pass


class FeatureUploadResult(BaseModel):
    """파일(CSV·XLS·XLSX) 업로드 결과입니다. 프론트엔드 FeatureUploadResult 타입과 동일합니다."""

    file_name: str
    saved_name: str
    size_bytes: int


class FeatureFileInfo(BaseModel):
    """data 폴더에 저장된 파일 한 개입니다. 프론트엔드 FeatureFileInfo 타입과 동일합니다."""

    file_name: str
    size_bytes: int
    # 저장(수정) 시각, ISO 8601 형식입니다.
    uploaded_at: str
