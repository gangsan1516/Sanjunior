from fastapi import APIRouter

from titanic.model.titanic_model import DatasetSummaryResponse

router = APIRouter()


@router.get("/titanic", response_model=DatasetSummaryResponse)
async def get_titanic():
    return {
        "datasetSummary": [
            {"label": "학습 데이터", "value": 0},
            {"label": "테스트 데이터", "value": 0},
            {"label": "학습 데이터 생존자", "value": 0},
            {"label": "생존율", "value": 0},
        ]
    }