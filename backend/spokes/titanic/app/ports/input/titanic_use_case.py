from abc import abstractmethod
from pathlib import Path

from backend.titanic.strategy.learning_strategy import LearningStrategy


class TitanicUseCase:

    def __init__(self):
        pass

@abstractmethod
def encode_row(row: dict[str, str]) -> dict[str, int]:
    ...
    @abstractmethod
    def preprocess(self) -> None:
        ...
        @abstractmethod
        def modeling(self, strategy: LearningStrategy) -> None:
            ...
            
            @abstractmethod
            def learning(
                   self, strategy: LearningStrategy | None = None
               ) -> dict[str, float]:
                ...
                @abstractmethod
                def summarize_learning(self) -> dict:
                    ...
                    @abstractmethod
                    def postprocessing(
                            self, strategy: LearningStrategy | None = None
                        ) -> list[int]:
                        ...
                        
                        @abstractmethod
                        def submit(
                                self, output_path: str | Path | None = None
                            ) -> list[dict[str, int]]:
                            ...
                            
                            @abstractmethod
                            def _require_preprocessed(self) -> None:
                                ...