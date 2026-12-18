---
paths:
  - "backend/titanic/**"
---

# 머신러닝 학습 규칙 (타이타닉)

타이타닉 생존 예측은 아래 순서로만 진행한다. 순서는 `service/titanic_service.py`의 `TitanicService`가 관리하고, 알고리즘은 `strategy/`의 전략 클래스가 담당한다.

```text
preprocess() → modeling() → learning() → postprocessing() → submit()
   전처리        전략 선택      스코어링       전체 학습·예측      제출 데이터
```

## 1. 전처리: `preprocess()`

- 한 행의 인코딩은 `TitanicModel.from_row(row).to_features()`로만 한다. 학습과 테스트 데이터에 같은 규칙을 적용한다.
- 정답(`Survived`)은 `label`로 분리하고 피처에 넣지 않는다.
- 피처는 아래 6개다. 바꿀 때는 `to_features()`, `FEATURE_COLUMNS`, `create_pipeline()`을 함께 수정한다.

| 피처 | 척도 | 인코딩 | 결측치 |
|---|---|---|---|
| `Pclass` | 순서 | 1, 2, 3 | - |
| `Gender` | 명목 | male 1, female 2 | - |
| `Title` | 명목 | 이름의 호칭을 1~7로 묶음 | 0 (모르는 호칭 포함) |
| `AgeGroup` | 순서 | 13, 19, 40, 60세 미만과 그 이상을 1~5로 구분 | 0 |
| `FareBand` | 순서 | 26.0 초과 1, 8.6625 초과 2, 나머지 3 | 3 |
| `Embarked` | 명목 | S 1, C 2, Q 3 | 1 (S) |

## 2. 전략: `strategy/`

- 알고리즘 하나에 파일 하나를 만들고 `LearningStrategy`를 상속한다.
- `__init__`에서 `super().__init__("이름")`을 호출하고, `create_model()`은 매번 새 모델을 반환한다.
- 난수를 쓰는 모델은 `random_state=42`로 고정한다.
- 스케일링과 교차검증은 전략마다 다시 만들지 않고 `LearningStrategy`의 것을 쓴다.
- 전략을 추가하거나 삭제할 때는 `TitanicService`의 import와 `self.strategies`도 함께 수정한다.

```python
from .learning_strategy import LearningStrategy


class SVMStrategy(LearningStrategy):

    def __init__(self):
        super().__init__("SVM")

    def create_model(self):
        return SVC(kernel="rbf")
```

## 3. 스코어링: `learning()`

- 명목 피처는 `OneHotEncoder`, 순서 피처는 `StandardScaler`로 변환한다.
- 변환기는 반드시 모델과 같은 `Pipeline` 안에 둔다. 교차검증 전에 전체 데이터로 `fit`하면 검증 데이터가 새어 들어간다.
- 점수는 `StratifiedKFold(n_splits=5, shuffle=True, random_state=42)`의 평균 정확도다. 모든 전략을 같은 조건으로 비교한다.
- 학습에 쓴 데이터로 잰 정확도를 성능으로 보고하지 않는다.
- 점수는 전원 사망으로 예측한 기준선(약 0.616)과 함께 해석한다.
- 전략을 선택하지 않으면 전체를, 선택했으면 그 전략만 평가한다.

## 4. 후처리: `postprocessing()`

- 스코어링 결과로 고른 전략을 `modeling()`으로 선택한 뒤 실행한다.
- 교차검증에 쓴 모델을 재사용하지 않고, 새 파이프라인을 전체 학습 데이터로 다시 학습해 예측한다.
- 예측값은 0 또는 1의 정수이고, 개수와 순서는 `test_ids`와 같아야 한다.

## 5. 제출: `submit()`

- `postprocessing()` 다음에만 실행한다. 컬럼은 `PassengerId`, `Survived`다.
- 사용자가 요청할 때만 CSV로 저장한다.
- `gender_submission.csv`는 제출 형식 예시다. 정답으로 여겨 정확도를 계산하지 않는다.

## 6. 테스트

- 테스트는 `backend/titanic/test_titanic.py`에 두고 `backend` 폴더에서 실행한다: `python -m pytest titanic/test_titanic.py -s`
- 전처리, 전략, 서비스를 수정하면 다시 실행한다.
- 모든 전략의 점수가 기준선보다 높은지, 예측 개수와 값이 맞는지 확인한다.
- 테스트를 통과시키려고 기준선을 낮추거나 전략을 빼지 않는다.
- 점수는 실제로 실행해서 나온 값만 보고한다.

## 참고: 2026-12-16 측정값

비교용 기록이며 합격 기준이 아니다. 전략 import 오타를 고치고 KNN을 복원한 임시 복사본에서 측정했다.

| SVM | KNN | XGBoost | RandomForest | LogisticRegression | DecisionTree | NaiveBayes |
|---|---|---|---|---|---|---|
| 0.826 | 0.817 | 0.816 | 0.815 | 0.814 | 0.806 | 0.633 |

