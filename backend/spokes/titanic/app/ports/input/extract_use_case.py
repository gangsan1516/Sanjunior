from abc import ABC, abstractmethod

from sympy import  union

from backend.spokes.titanic.domain.entities.processing_model import TitanicModel

class ExtractService(ABC):

   
    @abstractmethod
    def extract_train_data(self, data):
        ...
        
        
        
        @abstractmethod
        def extract_test_data( self, data):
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
                        def _list_passengers(self, file_name: str, columns: list[tuple[str, str, str]]) -> list[dict[str, str | None]]:
                            ...
                            @abstractmethod
                            def summarize_data(self) -> dict[str, int | float]:
                                ...
                                @abstractmethod
                                def summarize_features(self) -> list[dict[str, str | None]]:
                                    ...
                                    @abstractmethod
                                    def summarize_derived_features(self) -> list[dict[str, str | None]]:
                                        ...  
                                        @abstractmethod
                                        def preprocess_data(self, features: list[dict[str, str | None]]) -> dict[str, str | None]:
                                            ...
                                            @abstractmethod
                                            def _read_csv_rows(file_name: str, required_columns: list[str]) -> list[dict[str, str]]:
                                                ...
                                                @abstractmethod 
                                                def _count_outliers(numbers: list[float]) -> int | None:
                                                    ...
                                                    @abstractmethod
                                                    def _to_passenger(row: dict) -> TitanicModel:
                                                        ...
                                                        @abstractmethod
                                                        def _default_processing(missing_count: int, row_count: int, data_type: str) -> str:
                                                            ...
                                                            @abstractmethod
                                                            def _detect_data_type(values: list[str]) -> str:
                                                                ...
                                                                @abstractmethod
                                                                def read_csv(file_name: str) -> list[dict[str, str]]:
                                                                    ...
                                                                    @abstractmethod
                                                                    def read_train() -> list[dict[str, str]]:
                                                                        ...
                                                                       
                                                                        

