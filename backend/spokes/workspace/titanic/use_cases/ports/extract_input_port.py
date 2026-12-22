from abc import ABC, abstractmethod


class ExtractInputPort(ABC):

    @abstractmethod
    def extract_train_data(self, data):
        ...

    @abstractmethod
    def extract_test_data(self, data):
        ...

    @abstractmethod
    def list_train_passengers(self) -> list[dict[str, str | None]]:
        ...

    @abstractmethod
    def list_test_passengers(self) -> list[dict[str, str | None]]:
        ...

    @abstractmethod
    def list_survivors(self) -> list[dict[str, str | None]]:
        ...

    @abstractmethod
    def summarize_data(self) -> dict[str, int | float]:
        ...

    @abstractmethod
    def summarize_features(self) -> list[dict[str, str | int | float | None]]:
        ...

    @abstractmethod
    def summarize_derived_features(self) -> list[dict[str, str]]:
        ...

    @abstractmethod
    def preprocess_data(self, selections: list) -> dict:
        ...
