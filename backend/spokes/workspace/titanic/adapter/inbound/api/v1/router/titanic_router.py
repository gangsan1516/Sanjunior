from fastapi import APIRouter, HTTPException

from backend.spokes.workspace.titanic.adapter.inbound.api.v1.schema.titanic_schema import (
    DerivedFeature,
    FeatureSummary,
    Passenger,
)
from backend.spokes.workspace.titanic.domain.entities.feature_summary import PreprocessRequest, PreprocessResult
from backend.spokes.workspace.titanic.domain.entities.learning_result import LearningResult
from backend.spokes.workspace.titanic.domain.entities.prediction import PredictRequest, PredictResult
from backend.spokes.workspace.titanic.use_cases.interactors.extract_interactor import ExtractInteractor
from backend.spokes.workspace.titanic.use_cases.ports.titanic_repository_port import TitanicDataError

router = APIRouter()

@router.get("/titanic")
async def get_titanic():
    service = ExtractInteractor(model=None)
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
        return ExtractInteractor(model=None).summarize_data()
    except TitanicDataError as error:
        raise HTTPException(status_code=500, detail=str(error))

@router.get("/titanic/features", response_model=list[FeatureSummary])
async def get_titanic_features():
    try:
        return ExtractInteractor(model=None).summarize_features()
    except TitanicDataError as error:
        raise HTTPException(status_code=500, detail=str(error))

@router.get("/titanic/derived-features", response_model=list[DerivedFeature])
async def get_titanic_derived_features():
    return ExtractInteractor(model=None).summarize_derived_features()

@router.post("/titanic/preprocess", response_model=PreprocessResult)
async def preprocess_titanic(request: PreprocessRequest):
    try:
        return ExtractInteractor(model=None).preprocess_data(request.features)
    except TitanicDataError as error:
        raise HTTPException(status_code=500, detail=str(error))
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

@router.post("/titanic/learning", response_model=LearningResult)
def learn_titanic():
    # 학습 라이브러리(xgboost 등)는 무겁고 로드에 실패할 수 있어, 다른 API에 영향이 없도록 요청 시 불러옵니다.
    from backend.spokes.workspace.titanic.use_cases.interactors.titanic_interactor import TitanicInteractor as TitanicLearningService

    try:
        return TitanicLearningService().summarize_learning()
    except TitanicDataError as error:
        raise HTTPException(status_code=500, detail=str(error))

@router.get("/titanic/test", response_model=list[Passenger])
def get_test_passengers():
    try:
        return ExtractInteractor(model=None).list_test_passengers()
    except TitanicDataError as error:
        raise HTTPException(status_code=500, detail=str(error))

@router.get("/titanic/train", response_model=list[Passenger])
def get_train_passengers():
    try:
        return ExtractInteractor(model=None).list_train_passengers()
    except TitanicDataError as error:
        raise HTTPException(status_code=500, detail=str(error))

@router.get("/titanic/survivors", response_model=list[Passenger])
def get_survivors():
    try:
        return ExtractInteractor(model=None).list_survivors()
    except TitanicDataError as error:
        raise HTTPException(status_code=500, detail=str(error))

@router.post("/predict", response_model=PredictResult)
def predict(request: PredictRequest):
    # learn_titanic과 같은 이유로 요청 시 불러옵니다.
    from backend.spokes.workspace.titanic.use_cases.interactors.predict_interactor import PredictInteractor

    try:
        return PredictInteractor().predict(request.gender, request.age, request.pclass)
    except TitanicDataError as error:
        raise HTTPException(status_code=500, detail=str(error))

