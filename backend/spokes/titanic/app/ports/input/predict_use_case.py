from abc import abstractmethod


class PredictUseCase:

    def __init__(self):
        pass

@abstractmethod
def _to_features(gender: str, age: float | None, pclass: int) -> dict[str, float | None]:
    ...
    @abstractmethod
    def _load_model():
        ... 
        @abstractmethod
        def predict(self, gender: str, age: float, pclass: int) -> dict[str, int]:
            ...