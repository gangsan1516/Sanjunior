import csv
import json
import statistics
from pathlib import Path

import pandas as pd

from ..model.titanic_model import TitanicModel

# 정답(타깃) 컬럼입니다. 전처리 대상이 아니며 전처리 결과에 항상 포함됩니다.
TARGET_COLUMN = ("survived", "Survived", "nominal")

# (snake_case 피처명, CSV 컬럼명, 측정 척도)
FEATURE_COLUMNS = [
    ("passenger_id", "PassengerId", "nominal"),
    ("pclass", "Pclass", "ordinal"),
    ("name", "Name", "nominal"),
    ("gender", "Sex", "nominal"),
    ("age", "Age", "ratio"),
    ("sib_sp", "SibSp", "ratio"),
    ("parch", "Parch", "ratio"),
    ("ticket", "Ticket", "nominal"),
    ("fare", "Fare", "ratio"),
    ("cabin", "Cabin", "nominal"),
    ("embarked", "Embarked", "nominal"),
]

# passenger 인코딩 메서드로 만드는 파생 피처입니다. (피처명, 데이터 타입, 측정 척도)
DERIVED_FEATURES = [
    ("title", "string", "nominal"),      # encode_title: 호칭 7그룹
    ("age_band", "string", "ordinal"),   # encode_age: 나이대 0~5
    ("fare_band", "string", "ordinal"),  # encode_fare: 운임 3구간
]

# 결측률이 이 값을 넘으면 값을 채우지 않고 컬럼 삭제를 추천합니다.
MAX_FILL_MISSING_RATE = 0.5

# 원-핫 인코딩을 허용하는 최대 범주 수입니다. (name, ticket처럼 고유값이 많은 피처 방지)
MAX_ONE_HOT_CATEGORIES = 20

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


class TitanicDataError(Exception):
    """서버의 타이타닉 데이터 파일을 읽을 수 없거나 형식이 맞지 않을 때 발생합니다."""


class TitanicService:
    def __init__(self, model):
        pass

    def extract_train_data(self, data):
        train_data = self._read_csv_rows("train.csv", required_columns=["Survived"])
        print(f"[TITANIC] train_data length={len(train_data)}", flush=True)
        return train_data

    def extract_test_data(self, data):
        test_data = self._read_csv_rows("test.csv", required_columns=[])
        print(f"[TITANIC] test_data length={len(test_data)}", flush=True)
        return test_data

    def list_train_passengers(self) -> list[dict[str, str | None]]:
        return self._list_passengers("train.csv", [TARGET_COLUMN, *FEATURE_COLUMNS])

    def list_test_passengers(self) -> list[dict[str, str | None]]:
        passengers = self._list_passengers("test.csv", FEATURE_COLUMNS)
        return [{**passenger, "survived": None} for passenger in passengers]

    def list_survivors(self) -> list[dict[str, str | None]]:
        return [item for item in self.list_train_passengers() if item["survived"] == "1"]

    def _list_passengers(self, file_name: str, columns: list[tuple[str, str, str]]) -> list[dict[str, str | None]]:
        """CSV 컬럼명을 snake_case 피처명으로 바꾸고 빈 값은 None으로 둡니다."""
        rows = self._read_csv_rows(file_name, required_columns=[column for _, column, _ in columns])
        return [
            {feature: row[column] or None for feature, column, _ in columns}
            for row in rows
        ]

    def summarize_data(self) -> dict[str, int | float]:
        """프론트엔드 DATA_SUMMARY의 key와 동일한 영어 키로 요약을 반환합니다."""
        train_data = self.extract_train_data(data=None)
        test_data = self.extract_test_data(data=None)
        count = len(train_data)
        survivor_count = sum(1 for row in train_data if row["Survived"] == "1")
        summary = {
            "count": count,
            "test_count": len(test_data),
            "survivor_count": survivor_count,
            "survival_rate": round(survivor_count / count * 100, 1),
        }
        print(f"[TITANIC] summary={summary}", flush=True)
        return summary

    def summarize_features(self) -> list[dict[str, str | int | float | None]]:
        """train.csv의 정답 컬럼(survived)과 각 피처의 타입·척도·결측치·이상치를 요약합니다."""
        train_data = self._read_csv_rows(
            "train.csv",
            required_columns=[column for _, column, _ in [TARGET_COLUMN, *FEATURE_COLUMNS]],
        )
        row_count = len(train_data)
        features = []
        for feature, column, scale in [TARGET_COLUMN, *FEATURE_COLUMNS]:
            values = [row[column] for row in train_data if row[column] != ""]
            missing_count = row_count - len(values)
            data_type = self._detect_data_type(values)
            outlier_count = None
            if scale == "ratio":
                try:
                    numbers = [float(value) for value in values]
                except ValueError as error:
                    raise TitanicDataError(f"train.csv의 {column} 컬럼에 숫자가 아닌 값이 있습니다.") from error
                outlier_count = self._count_outliers(numbers)
            features.append({
                "feature": feature,
                "data_type": data_type,
                "scale": scale,
                "missing_count": missing_count,
                "missing_rate": round(missing_count / row_count * 100, 1),
                "outlier_count": outlier_count,
                "is_target": feature == TARGET_COLUMN[0],
                "default_processing": self._default_processing(missing_count, row_count, data_type),
            })
        print(f"[TITANIC] features count={len(features)}", flush=True)
        return features

    def summarize_derived_features(self) -> list[dict[str, str]]:
        """파생 피처(호칭·나이대·운임 밴드)의 타입과 척도를 반환합니다."""
        return [
            {"feature": feature, "data_type": data_type, "scale": scale}
            for feature, data_type, scale in DERIVED_FEATURES
        ]

    def preprocess_data(self, selections: list) -> dict:
        """선택한 원본 피처에 처리 방법을 적용하고 결과 요약과 상위 5행을 반환합니다.

        selections는 feature, processing 속성을 가진 항목의 목록입니다.
        처리할 수 없는 조합이면 ValueError, 데이터 파일 문제면 TitanicDataError를 발생시킵니다.
        """
        train_path = DATA_DIR / "train.csv"
        renamed_columns = {column: feature for feature, column, _ in FEATURE_COLUMNS}
        renamed_columns["Survived"] = "survived"
        try:
            train_frame = pd.read_csv(train_path).rename(columns=renamed_columns)
        except FileNotFoundError as error:
            raise TitanicDataError("train.csv 파일을 찾을 수 없습니다.") from error
        except (pd.errors.ParserError, pd.errors.EmptyDataError, UnicodeDecodeError) as error:
            raise TitanicDataError("train.csv 파일 형식이 올바르지 않습니다.") from error
        missing_columns = [
            column for column in ["survived", *renamed_columns.values()] if column not in train_frame.columns
        ]
        if missing_columns:
            raise TitanicDataError(f"train.csv에 필요한 컬럼이 없습니다: {', '.join(missing_columns)}")
        if train_frame.empty:
            raise TitanicDataError("train.csv에 데이터가 없습니다.")

        try:
            passengers = [self._to_passenger(row) for row in train_frame.to_dict("records")]
        except (TypeError, ValueError) as error:
            raise TitanicDataError("train.csv의 승객 데이터 형식이 올바르지 않습니다.") from error

        output_frame = train_frame[["survived"]].copy()
        row_mask = pd.Series(True, index=train_frame.index)
        for selection in selections:
            feature, processing = selection.feature, selection.processing
            series = train_frame[feature]
            is_numeric = pd.api.types.is_numeric_dtype(series)
            if processing in ("fill_median", "standard_scaling", "remove_outliers") and not is_numeric:
                raise ValueError(f"{feature}는 수치형이 아니라 {processing}을 적용할 수 없습니다.")
            if processing in ("fill_median", "fill_mode", "standard_scaling", "remove_outliers") and series.isna().all():
                raise ValueError(f"{feature}는 값이 모두 비어 있어 {processing}을 적용할 수 없습니다.")

            if processing == "drop":
                continue
            if processing == "keep":
                output_frame[feature] = series
            elif processing == "fill_median":
                output_frame[feature] = series.fillna(series.median())
            elif processing == "fill_mode":
                output_frame[feature] = series.fillna(series.mode().iloc[0])
            elif processing == "binning":
                if feature == "age":
                    output_frame[feature] = [item.encode_age() for item in passengers]
                elif feature == "fare":
                    output_frame[feature] = [item.encode_fare() for item in passengers]
                else:
                    raise ValueError(f"{feature}는 구간화 기준이 없습니다. (age, fare만 가능)")
            elif processing == "label_encoding":
                if feature == "gender":
                    output_frame[feature] = [item.encode_gender() for item in passengers]
                elif feature == "embarked":
                    output_frame[feature] = [item.encode_embarked() for item in passengers]
                else:
                    categories = sorted(series.dropna().astype(str).unique())
                    codes = {category: code for code, category in enumerate(categories, start=1)}
                    output_frame[feature] = series.astype(str).map(codes).where(series.notna())
            elif processing == "one_hot_encoding":
                category_count = series.nunique()
                if category_count > MAX_ONE_HOT_CATEGORIES:
                    raise ValueError(
                        f"{feature}는 범주가 {category_count}개라 원-핫 인코딩할 수 없습니다. "
                        f"(최대 {MAX_ONE_HOT_CATEGORIES}개)"
                    )
                dummies = pd.get_dummies(series, prefix=feature, dtype=int)
                output_frame = pd.concat([output_frame, dummies], axis=1)
            elif processing == "standard_scaling":
                standard_deviation = series.std()
                if pd.isna(standard_deviation) or standard_deviation == 0:
                    raise ValueError(f"{feature}는 값이 모두 같아 표준화할 수 없습니다.")
                output_frame[feature] = ((series - series.mean()) / standard_deviation).round(4)
            elif processing == "remove_outliers":
                q1, q3 = series.quantile(0.25), series.quantile(0.75)
                iqr = q3 - q1
                row_mask &= series.between(q1 - 1.5 * iqr, q3 + 1.5 * iqr) | series.isna()
                output_frame[feature] = series

        output_frame = output_frame[row_mask]
        result = {
            "row_count": len(output_frame),
            "column_count": len(output_frame.columns),
            "missing_count": int(output_frame.isna().sum().sum()),
            "columns": list(output_frame.columns),
            # to_json을 거쳐 NaN은 null, numpy 숫자는 파이썬 숫자로 바꿉니다.
            "preview_rows": json.loads(output_frame.head(5).to_json(orient="records")),
        }
        print(
            f"[TITANIC] preprocess rows={result['row_count']} columns={result['column_count']}",
            flush=True,
        )
        return result

    @staticmethod
    def _read_csv_rows(file_name: str, required_columns: list[str]) -> list[dict[str, str]]:
        """data 폴더의 CSV를 읽어 행 목록으로 반환합니다. 파일·컬럼·행이 없으면 TitanicDataError를 발생시킵니다."""
        file_path = DATA_DIR / file_name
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

    @staticmethod
    def _count_outliers(numbers: list[float]) -> int | None:
        """IQR 기준 이상치 개수를 반환합니다. 값이 2개 미만이면 계산할 수 없어 None을 반환합니다."""
        if len(numbers) < 2:
            return None
        q1, _, q3 = statistics.quantiles(numbers, n=4, method="inclusive")
        iqr = q3 - q1
        lower_bound, upper_bound = q1 - 1.5 * iqr, q3 + 1.5 * iqr
        return sum(1 for number in numbers if number < lower_bound or number > upper_bound)

    @staticmethod
    def _to_passenger(row: dict) -> TitanicModel:
        """snake_case 컬럼의 train.csv 한 행을 TitanicModel로 바꿉니다. NaN은 None으로 둡니다."""
        values = {key: (None if pd.isna(value) else value) for key, value in row.items()}
        return TitanicModel(
            passenger_id=int(values["passenger_id"]),
            survived=None if values["survived"] is None else int(values["survived"]),
            pclass=int(values["pclass"]),
            name=values["name"],
            gender=values["gender"],
            age=values["age"],
            sib_sp=int(values["sib_sp"]),
            parch=int(values["parch"]),
            ticket=values["ticket"],
            fare=values["fare"],
            cabin=values["cabin"],
            embarked=values["embarked"],
        )

    @staticmethod
    def _default_processing(missing_count: int, row_count: int, data_type: str) -> str:
        """결측치가 남지 않는 기본 처리 방법을 추천합니다.

        결측치 없음은 keep, 결측률 50% 초과는 drop,
        그 외 수치형은 fill_median, 문자열은 fill_mode를 반환합니다.
        """
        if missing_count == 0:
            return "keep"
        if missing_count / row_count > MAX_FILL_MISSING_RATE:
            return "drop"
        if data_type in ("integer", "float"):
            return "fill_median"
        return "fill_mode"

    @staticmethod
    def _detect_data_type(values: list[str]) -> str:
        """결측치를 뺀 값이 모두 정수면 integer, 모두 실수면 float, 아니면 string을 반환합니다."""
        try:
            for value in values:
                int(value)
            return "integer"
        except ValueError:
            pass
        try:
            for value in values:
                float(value)
            return "float"
        except ValueError:
            return "string"


def read_csv(file_name: str) -> list[dict[str, str]]:
    """data 폴더의 CSV를 행 목록으로 반환합니다."""
    return TitanicService._read_csv_rows(file_name, required_columns=[])


def read_train() -> list[dict[str, str]]:
    """정답(Survived) 컬럼이 있는 train.csv를 행 목록으로 반환합니다."""
    return TitanicService._read_csv_rows("train.csv", required_columns=["Survived"])


if __name__ == "__main__":
    TitanicService(model=None).extract_train_data(data=None)
