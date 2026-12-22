import csv
from pathlib import Path

import pandas as pd

from backend.spokes.workspace.titanic.use_cases.ports.titanic_repository_port import (
    TitanicDataError,
    TitanicRepositoryPort,
)

DATA_DIR = Path(__file__).resolve().parents[3] / "data"


class CsvTitanicRepository(TitanicRepositoryPort):

    def __init__(self, data_dir: Path = DATA_DIR):
        self.data_dir = data_dir

    def read_rows(self, file_name: str, required_columns: list[str]) -> list[dict[str, str]]:
        file_path = self.data_dir / file_name
        try:
            with file_path.open(encoding="utf-8", newline="") as file:
                reader = csv.DictReader(file)
                rows = list(reader)
                columns = reader.fieldnames or []
        except FileNotFoundError as error:
            raise TitanicDataError(f"{file_name} 파일을 찾을 수 없습니다.") from error
        except (csv.Error, UnicodeDecodeError) as error:
            raise TitanicDataError(f"{file_name} 파일 형식이 올바르지 않습니다.") from error
        missing_columns = [column for column in required_columns if column not in columns]
        if missing_columns:
            raise TitanicDataError(f"{file_name}에 필요한 컬럼이 없습니다: {', '.join(missing_columns)}")
        if not rows:
            raise TitanicDataError(f"{file_name}에 데이터가 없습니다.")
        return rows

    def read_frame(self, file_name: str) -> pd.DataFrame:
        try:
            return pd.read_csv(self.data_dir / file_name)
        except FileNotFoundError as error:
            raise TitanicDataError(f"{file_name} 파일을 찾을 수 없습니다.") from error
        except (pd.errors.ParserError, pd.errors.EmptyDataError, UnicodeDecodeError) as error:
            raise TitanicDataError(f"{file_name} 파일 형식이 올바르지 않습니다.") from error

    def write_rows(self, output_path: str | Path, field_names: list[str], rows: list[dict]) -> None:
        with Path(output_path).open("w", encoding="utf-8", newline="") as file:
            writer = csv.DictWriter(file, fieldnames=field_names)
            writer.writeheader()
            writer.writerows(rows)
