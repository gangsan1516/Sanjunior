from functools import lru_cache

import pandas as pd

from ..strategy.xgboost_strategy import XGBoostStrategy
from .extract_service import read_train


def _to_features(gender: str, age: float | None, pclass: int) -> dict[str, float | None]:
    """화면에서 입력받는 세 값만 사용합니다. 나이 결측은 모델이 직접 처리합니다."""
    return {"pclass": pclass, "is_female": int(gender == "female"), "age": age}


@lru_cache(maxsize=1)
def _load_model():
    """train.csv 전체로 한 번만 학습하고 이후 요청에서는 재사용합니다."""
    rows = read_train()
    features = pd.DataFrame([
        _to_features(row["Sex"], float(row["Age"]) if row["Age"] else None, int(row["Pclass"]))
        for row in rows
    ])
    label = [int(row["Survived"]) for row in rows]
    return XGBoostStrategy().create_model().fit(features, label)


class PredictService:
    def predict(self, gender: str, age: float, pclass: int) -> dict[str, int]:
        """성별, 나이, 객실 등급으로 생존 여부를 예측합니다. 1이면 생존, 0이면 사망입니다."""
        features = pd.DataFrame([_to_features(gender, age, pclass)])
        result = {"survived": int(_load_model().predict(features)[0])}
        print(f"[TITANIC] predict gender={gender} age={age} pclass={pclass} result={result}", flush=True)
        return result
