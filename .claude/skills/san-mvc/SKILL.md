---
name: san-mvc
description: backend에 controller / model / service 구조의 기능을 템플릿으로 만든다.
argument-hint: "[기능 이름] [데이터 파일 경로]"
disable-model-invocation: true
---

# san-mvc

`backend/<기능 이름>/`에 MVC 구조를 만든다. 요청: $ARGUMENTS

## 1. 먼저 확인한다 (MUST)

- 기능 이름(snake_case)과 사용할 데이터 파일. 없거나 불분명하면 만들기 전에 사용자에게 묻는다.
- 데이터의 실제 컬럼, 자료형, 결측치. 컬럼을 추측하지 않고 파일을 열어 확인한다.
- `backend/<기능 이름>/`에 이미 있는 파일. 사용자 확인 없이 덮어쓰지 않는다.
- 정답 컬럼이 있는 분류 문제인지. 이에 따라 2번이나 3번을 따른다.

## 2. 정답이 있는 분류 문제: 템플릿 사용

| 템플릿 | 만들 파일 |
|---|---|
| [controller.py.tmpl](templates/controller.py.tmpl) | `controller/<기능 이름>_controller.py` |
| [model.py.tmpl](templates/model.py.tmpl) | `model/<기능 이름>_model.py` |
| [service.py.tmpl](templates/service.py.tmpl) | `service/<기능 이름>_service.py` |

`model/`과 `service/`에는 빈 `__init__.py`도 만든다.

### 이름 치환

| 템플릿의 글자 | 바꿀 값 | 예 |
|---|---|---|
| `feature_name` | 기능 이름, snake_case | `customer_churn` |
| `FeatureName` | 기능 이름, PascalCase | `CustomerChurn` |
| `FEATURE_NAME` | 로그용 대문자 이름 | `CUSTOMER_CHURN` |
| `ID_COLUMN` | 행을 구분하는 CSV 컬럼명 (정수) | `CustomerId` |
| `TARGET_COLUMN` | 정답 CSV 컬럼명 (정수) | `Churned` |

### 주석 자리 채우기

`# <이름>` 줄을 지우고 같은 들여쓰기로 코드를 넣는다.

| 자리 | 넣을 코드 | 예 |
|---|---|---|
| `# <fields>` | 모델 필드 | `age: str \| None` |
| `# <field_values>` | CSV 값을 필드에 대입 | `age=row["Age"],` |
| `# <encoders>` | 피처별 인코딩 메서드 | `def encode_age(self) -> int:` |
| `# <feature_values>` | 피처 이름과 값 | `"AgeGroup": self.encode_age(),` |
| `# <feature_columns>` | `to_features()`의 키와 같은 이름·순서 | `"AgeGroup", "Plan",` |
| `# <strategy_imports>` | 전략 import | `from ..strategy.knn_strategy import KNNStrategy` |
| `# <strategy_instances>` | 비교할 전략 객체 | `KNNStrategy(),` |

템플릿 맨 위 주석 블록은 지운다.

### 템플릿이 없는 파일

아래 파일도 있어야 동작한다. `backend/titanic`의 같은 파일을 구조만 참고해 만들고, 타이타닉 전용 이름·컬럼·기준값은 가져오지 않는다.

- `service/extract_service.py`: `read_train()`, `read_csv(file_name)`, `<FeatureName>DataError`
- `strategy/learning_strategy.py`: `name`, `create_pipeline()`, `execute(train, label)`
- `strategy/<알고리즘>_strategy.py`: 비교할 알고리즘마다 하나

알고리즘, 전처리, 검증 방법, 지표는 데이터에 맞게 고르고 이유를 보고한다. 프로젝트 루트의 `ML_COMMON_RULES.md`를 따른다.

## 3. 그 외: 단순 구조

정답 컬럼이 없거나 조회만 하는 기능에는 템플릿을 쓰지 않는다. `backend/cctv`처럼 controller, model, service를 하나씩만 만든다. 회귀 문제는 템플릿을 참고하되 정답의 정수 변환, 기준선, 정확도를 회귀에 맞게 바꾼다.

## 4. 공통 규칙 (MUST)

- Router는 요청 검증, Service 호출, 응답만 맡는다. 데이터 가공과 필드명 변환은 Service에서 한다.
- 응답은 Pydantic 모델로 정의하고, 키는 영어 snake_case로 쓴다.
- 데이터 파일이 없거나 형식이 틀리면 명확한 HTTP 오류를 반환한다.
- `backend/main.py`에 라우터 import와 `include_router` 두 줄을 추가한다.
- 새 라이브러리가 필요하면 설치하기 전에 묻는다. `requirements.txt`와 `.env`를 임의로 수정하지 않는다.

## 5. 완료 전 확인 (MUST)

- 생성한 코드에 `feature_name`, `FeatureName`, `FEATURE_NAME`, `ID_COLUMN`, `TARGET_COLUMN`, `# <`가 남아 있지 않다.
- 새 API를 실제로 호출해 정상 응답과 오류 응답을 확인한다.
- 기존 API가 그대로 동작한다.
- 만든 파일, 확인한 결과, 확인하지 못한 항목을 보고한다.
