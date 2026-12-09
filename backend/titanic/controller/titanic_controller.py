from fastapi import APIRouter

from titanic.service.titanic_service import TitanicService

router = APIRouter()

@router.get("/titanic")
async def get_titanic():
    service = TitanicService(model=None)
    train_data = service.extract_train_data(data=None)
    test_data = service.extract_test_data(data=None)
    survivor_count = sum(1 for row in train_data if row["Survived"] == "1")
    result = {
        "message": f"학습 데이터 {len(train_data)}건",
        "testCount": len(test_data),
        "survivorCount": survivor_count,
        "survivalRate": round(survivor_count / len(train_data) * 100, 1),
    }
    print(f"[TITANIC] result={result}", flush=True)
    return result

@router.get("/titanic/test")
async def get_titanic_test():
    test_data = TitanicService(model=None).extract_test_data(data=None)
    return {"message": f"테스트 데이터 {len(test_data)}건"}

@router.get("/titanic/summary")
async def get_titanic_summary():
    service = TitanicService(model=None)
    train_data = service.extract_train_data(data=None)
    test_data = service.extract_test_data(data=None)
    survivor_count = sum(1 for row in train_data if row["Survived"] == "1")
    return {
        "trainCount": len(train_data),
        "testCount": len(test_data),
        "survivorCount": survivor_count,
    }
