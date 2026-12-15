from fastapi import APIRouter, HTTPException

from ..model.feature_summary import (
    DerivedFeature,
    FeatureSummary,
    PreprocessRequest,
    PreprocessResult,
)
from ..service.extract_service import TitanicDataError, TitanicService

router = APIRouter()

@router.get("/titanic")
async def get_titanic():
    service = TitanicService(model=None)
    try:
        train_data = service.extract_train_data(data=None)
        test_data = service.extract_test_data(data=None)
    except TitanicDataError as error:
        raise HTTPException(status_code=500, detail=str(error))
    survivor_count = sum(1 for row in train_data if row["Survived"] == "1")
    result = {
        "message": f"학습 데이터 {len(train_data)}건",
        "testCount": len(test_data),
        "survivorCount": survivor_count,
        "survivalRate": round(survivor_count / len(train_data) * 100, 1),
    }
    print(f"[TITANIC] result={result}", flush=True)
    return result

@router.get("/titanic/summary")
async def get_titanic_summary():
    try:
        return TitanicService(model=None).summarize_data()
    except TitanicDataError as error:
        raise HTTPException(status_code=500, detail=str(error))

@router.get("/titanic/features", response_model=list[FeatureSummary])
async def get_titanic_features():
    try:
        return TitanicService(model=None).summarize_features()
    except TitanicDataError as error:
        raise HTTPException(status_code=500, detail=str(error))

@router.get("/titanic/derived-features", response_model=list[DerivedFeature])
async def get_titanic_derived_features():
    return TitanicService(model=None).summarize_derived_features()

@router.post("/titanic/preprocess", response_model=PreprocessResult)
async def preprocess_titanic(request: PreprocessRequest):
    try:
        return TitanicService(model=None).preprocess_data(request.features)
    except TitanicDataError as error:
        raise HTTPException(status_code=500, detail=str(error))
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

@router.get("/titanic/test")
def get_test_passengers():
      return None

@router.get("/titanic/train")
def get_train_passengers():
      return None

@router.get("/titanic/survivors")
def get_survivors():
    return None
