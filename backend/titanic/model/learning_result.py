from pydantic import BaseModel


class AlgorithmScore(BaseModel):
    """알고리즘 한 개의 교차검증 결과입니다. 프론트엔드 TitanicAlgorithmScore 타입과 동일합니다."""

    name: str
    # 교차검증 평균 정확도(%)입니다.
    accuracy: float
    is_best: bool


class LearningResult(BaseModel):
    """모델 학습 결과입니다. 프론트엔드 TitanicLearningResult 타입과 동일합니다."""

    train_count: int
    # 모두 다수 클래스로 예측했을 때의 정확도(%)입니다.
    baseline_accuracy: float
    # 정확도가 높은 순서입니다.
    scores: list[AlgorithmScore]
