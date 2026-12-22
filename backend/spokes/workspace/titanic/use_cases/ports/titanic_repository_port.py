from abc import ABC, abstractmethod
from pathlib import Path

import pandas as pd


class TitanicDataError(Exception):
    """서버의 타이타닉 데이터 파일을 읽을 수 없거나 형식이 맞지 않을 때 발생합니다."""


class TitanicRepositoryPort(ABC):

    @abstractmethod
    def read_rows(self, file_name: str, required_columns: list[str]) -> list[dict[str, str]]:
        """데이터 파일을 행 목록으로 돌려줍니다. 파일·컬럼·행이 없으면 TitanicDataError를 발생시킵니다."""

    @abstractmethod
    def read_frame(self, file_name: str) -> pd.DataFrame:
        """데이터 파일을 DataFrame으로 돌려줍니다. 읽을 수 없으면 TitanicDataError를 발생시킵니다."""

    @abstractmethod
    def write_rows(self, output_path: str | Path, field_names: list[str], rows: list[dict]) -> None:
        """행 목록을 CSV 파일로 저장합니다."""
