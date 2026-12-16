import csv
from pathlib import Path

import pandas as pd

from cctv.service.xlsx_reader import XlsxFormatError, read_first_sheet

# 서울시 자치구별 CCTV 현황 원본 파일입니다.
CCTV_PATH = (
    Path(__file__).resolve().parents[2]
    / "launcher" / "feature" / "data" / "cctv_in_seoul.csv"
)

# 범죄예방 수사용 CCTV의 연도별 누적 설치 현황 원본 파일입니다.
CRIME_PREVENTION_PATH = (
    Path(__file__).resolve().parents[1]
    / "data" / "서울시 자치구 (범죄예방 수사용) CCTV 설치현황('26.6.30 기준).xlsx"
)

# CSV 컬럼명 → 응답 필드명
COLUMN_FIELDS = {
    "기관명": "district",
    "소계": "total",
    "2013년도 이전": "installed_until_2013",
    "2014년": "installed_2014",
    "2015년": "installed_2015",
    "2016년": "installed_2016",
}


class CctvDataError(Exception):
    """CCTV 데이터 파일을 읽을 수 없거나 형식이 맞지 않을 때 발생합니다."""


class CctvService:
    def list_districts(self) -> list[dict[str, str | int]]:
        """자치구별 CCTV 설치 현황을 CSV 순서대로 반환합니다."""
        try:
            with CCTV_PATH.open(encoding="utf-8-sig", newline="") as file:
                rows = list(csv.DictReader(file))
        except FileNotFoundError as error:
            raise CctvDataError("cctv_in_seoul.csv 파일을 찾을 수 없습니다.") from error
        except (csv.Error, UnicodeDecodeError) as error:
            raise CctvDataError("cctv_in_seoul.csv 파일 형식이 올바르지 않습니다.") from error
        if not rows:
            raise CctvDataError("cctv_in_seoul.csv에 데이터가 없습니다.")

        try:
            return [
                {
                    field: row[column] if field == "district" else int(row[column])
                    for column, field in COLUMN_FIELDS.items()
                }
                for row in rows
            ]
        except (KeyError, TypeError, ValueError) as error:
            raise CctvDataError("cctv_in_seoul.csv의 컬럼이나 값이 올바르지 않습니다.") from error

    def profile_crime_prevention(self) -> dict:
        """범죄예방 수사용 CCTV 엑셀의 컬럼 통계와 데이터 품질 점검 결과를 반환합니다."""
        title, frame, totals, notes = self._read_crime_prevention()
        periods = list(frame.columns[1:])
        counts = frame[periods]
        first, latest = periods[0], periods[-1]

        return {
            "file_name": CRIME_PREVENTION_PATH.name,
            "title": title,
            "notes": notes,
            "row_count": len(frame),
            "column_count": len(frame.columns),
            "missing_count": int(frame.isna().sum().sum()),
            "duplicate_district_count": int(frame["구분"].duplicated().sum()),
            "first_period": first,
            "latest_period": latest,
            "columns": [self._profile_column(counts[period], totals[period]) for period in periods],
            "decreases": self._find_decreases(frame, periods),
            "districts": [
                {
                    "district": row["구분"],
                    "first_count": self._to_int(row[first]),
                    "latest_count": self._to_int(row[latest]),
                    "growth_rate": (
                        round((row[latest] / row[first] - 1) * 100, 1)
                        if row[first] > 0 and pd.notna(row[latest])
                        else None
                    ),
                }
                for _, row in frame.sort_values(latest, ascending=False).iterrows()
            ],
        }

    @staticmethod
    def _to_int(value) -> int | None:
        return None if pd.isna(value) else int(value)

    @classmethod
    def _profile_column(cls, column: pd.Series, reported_total) -> dict:
        """한 기간의 기초 통계입니다. 결측치는 통계에서 제외합니다."""
        if column.notna().sum() < 2:
            raise CctvDataError(f"{CRIME_PREVENTION_PATH.name}의 {column.name} 값이 부족합니다.")
        computed_total = int(column.sum())
        reported_total = cls._to_int(reported_total)
        return {
            "period": column.name,
            "missing_count": int(column.isna().sum()),
            "min": int(column.min()),
            "median": float(column.median()),
            "mean": round(float(column.mean()), 1),
            "max": int(column.max()),
            "std": round(float(column.std()), 1),
            "computed_total": computed_total,
            "reported_total": reported_total,
            "is_total_matched": computed_total == reported_total,
        }

    @staticmethod
    def _find_decreases(frame: pd.DataFrame, periods: list[str]) -> list[dict]:
        """누적 수량인데 직전 기간보다 줄어든 구간을 찾습니다."""
        return [
            {
                "district": row["구분"],
                "previous_period": previous,
                "period": current,
                "previous_count": int(row[previous]),
                "count": int(row[current]),
            }
            for _, row in frame.iterrows()
            for previous, current in zip(periods, periods[1:])
            if row[current] < row[previous]
        ]

    @staticmethod
    def _read_crime_prevention() -> tuple[str, pd.DataFrame, pd.Series, list[str]]:
        """제목, 자치구별 표, 원본의 합계 행, 주석을 나누어 반환합니다."""
        name = CRIME_PREVENTION_PATH.name
        try:
            rows = read_first_sheet(CRIME_PREVENTION_PATH)
        except FileNotFoundError as error:
            raise CctvDataError(f"{name} 파일을 찾을 수 없습니다.") from error
        except XlsxFormatError as error:
            raise CctvDataError(f"{name} 파일 형식이 올바르지 않습니다.") from error

        header_index = next((i for i, row in enumerate(rows) if "구분" in row.values()), None)
        if header_index is None:
            raise CctvDataError(f"{name}에서 '구분' 컬럼을 찾을 수 없습니다.")
        # 순번은 행 번호일 뿐이라 분석에서 제외합니다.
        header = {key: text for key, text in rows[header_index].items() if text != "순번"}
        body = rows[header_index + 1:]
        notes = [text for row in body for text in row.values() if text.startswith("※")]

        table = pd.DataFrame(
            [{label: row.get(key) for key, label in header.items()} for row in body]
        ).dropna(subset=["구분"])
        periods = [column for column in table.columns if column != "구분"]
        try:
            table[periods] = table[periods].apply(pd.to_numeric)
        except ValueError as error:
            raise CctvDataError(f"{name}에 숫자가 아닌 설치 수량이 있습니다.") from error

        is_total = table["구분"] == "계"
        frame = table[~is_total].reset_index(drop=True)
        if is_total.sum() != 1 or frame.empty or not periods:
            raise CctvDataError(f"{name}의 합계 행이나 자치구 데이터가 올바르지 않습니다.")
        title = next(iter(rows[0].values())) if header_index > 0 else name
        return title, frame[["구분", *periods]], table[is_total].iloc[0], notes
