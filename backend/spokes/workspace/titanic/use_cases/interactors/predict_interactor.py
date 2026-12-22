import pandas as pd

from backend.spokes.workspace.titanic.adapter.outbound.repository.csv_titanic_repository import CsvTitanicRepository
from backend.spokes.workspace.titanic.domain.strategy.xgboost_strategy import XGBoostStrategy
from backend.spokes.workspace.titanic.use_cases.ports.predict_input_port import PredictInputPort
from backend.spokes.workspace.titanic.use_cases.ports.titanic_repository_port import TitanicRepositoryPort


def _to_features(gender: str, age: float | None, pclass: int) -> dict[str, float | None]:
    """화면에서 입력받는 세 값만 사용합니다. 나이 결측은 모델이 직접 처리합니다."""
    return {"pclass": pclass, "is_female": int(gender == "female"), "age": age}


class PredictInteractor(PredictInputPort):
    # 기본 저장소로 학습한 모델은 한 번만 만들고 이후 요청에서 재사용합니다.
    _default_model = None

    def __init__(self, repository: TitanicRepositoryPort | None = None):
        self.repository = repository or CsvTitanicRepository()
        self._use_default_cache = repository is None

    def _load_model(self):
        """train.csv 전체로 학습한 모델을 돌려줍니다."""
        if self._use_default_cache and PredictInteractor._default_model is not None:
            return PredictInteractor._default_model
        rows = self.repository.read_rows("train.csv", required_columns=["Survived"])
        features = pd.DataFrame([
            _to_features(row["Sex"], float(row["Age"]) if row["Age"] else None, int(row["Pclass"]))
            for row in rows
        ])
        label = [int(row["Survived"]) for row in rows]
        model = XGBoostStrategy().create_model().fit(features, label)
        if self._use_default_cache:
            PredictInteractor._default_model = model
        return model

    def predict(self, gender: str, age: float, pclass: int) -> dict[str, int]:
        """성별, 나이, 객실 등급으로 생존 여부를 예측합니다. 1이면 생존, 0이면 사망입니다."""
        features = pd.DataFrame([_to_features(gender, age, pclass)])
        result = {"survived": int(self._load_model().predict(features)[0])}
        print(f"[TITANIC] predict gender={gender} age={age} pclass={pclass} result={result}", flush=True)
        return result
