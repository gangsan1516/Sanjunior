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


class FeatureFilePreview(BaseModel):
    """저장된 파일의 앞부분입니다. 프론트엔드 FeatureFilePreview 타입과 동일합니다."""

    file_name: str
    # 파일 전체에서 값이 있는 행과 열의 개수입니다.
    total_rows: int
    total_columns: int
    # 미리보기 행입니다. 모든 행의 열 개수가 같고, 빈 셀은 빈 문자열입니다.
    rows: list[list[str]]
