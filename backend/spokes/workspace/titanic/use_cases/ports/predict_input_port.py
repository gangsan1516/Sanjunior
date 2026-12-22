from abc import ABC, abstractmethod


class PredictInputPort(ABC):

    @abstractmethod
    def predict(self, gender: str, age: float, pclass: int) -> dict[str, int]:
        ...
