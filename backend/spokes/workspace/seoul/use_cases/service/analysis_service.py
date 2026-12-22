from itertools import permutations
from pathlib import Path

import numpy as np
import pandas as pd

from backend.spokes.workspace.seoul.domain.model.correlation_model import (
    BandPointModel,
    CorrelationGroupModel,
    CorrelationPairModel,
    CorrelationVariableModel,
    HistogramBinModel,
    SeoulCorrelationModel,
)
from backend.spokes.workspace.seoul.domain.model.heatmap_model import HeatmapGroupModel, HeatmapRowModel, SeoulHeatmapModel

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
CRIME_YEAR = 2021
BAND_STEPS = 20

# 화면 버튼 순서대로 (key, 제목, 설명 앞부분, [(컬럼, 축 이름)]) 입니다.
GROUPS = [
    (
        "crime_types",
        "범죄 유형 간 관계",
        "강도·살인·폭력의 발생 지수를 비교합니다.",
        [("robbery", "강도"), ("murder", "살인"), ("violence", "폭력")],
    ),
    (
        "occurrence",
        "인구·CCTV와 발생",
        "인구·CCTV 대수와 5대 범죄 발생 건수를 비교합니다.",
        [("population", "인구"), ("cctv_count", "CCTV"), ("occurrence_count", "발생")],
    ),
    (
        "arrest_rate",
        "인구·CCTV와 검거율",
        "인구·CCTV 대수와 5대 범죄 검거율을 비교합니다.",
        [("population", "인구"), ("cctv_count", "CCTV"), ("arrest_rate", "검거율")],
    ),
    (
        "population_adjusted",
        "인구 보정 전후",
        "발생 건수를 인구 1만 명당 발생으로 보정하기 전후를 비교합니다.",
        [("population", "인구"), ("occurrence_count", "발생 건수"), ("occurrence_per_10k", "1만 명당 발생")],
    ),
]

CRIME_TYPES = {"강도": "robbery", "살인": "murder", "폭력": "violence"}


def _t_critical(degrees: int) -> float:
    """양측 95% t 임계값을 정규분포에서 근사합니다(Cornish-Fisher)."""
    z = 1.959964
    return z + (z**3 + z) / (4 * degrees) + (5 * z**5 + 16 * z**3 + 3 * z) / (96 * degrees**2)


def _with_and(word: str) -> str:
    """받침이 있으면 '과', 없으면 '와'를 붙입니다."""
    last = word[-1]
    has_final = "가" <= last <= "힣" and (ord(last) - ord("가")) % 28 != 0
    return word + ("과" if has_final else "와")


class AnalysisService:

    def __init__(self):
        pass

    def get_correlation(self) -> SeoulCorrelationModel:
        """자치구 지표를 최대값 1인 지수로 바꿔 버튼별 산점도 행렬을 만듭니다."""
        table = self._read_table()
        groups = []
        for key, title, lead, columns in GROUPS:
            variables = [self._variable(column, label, table[column]) for column, label in columns]
            # 행렬의 위·아래 칸은 x·y가 바뀌므로 두 방향을 모두 계산합니다.
            pairs = [self._pair(x, y) for x, y in permutations(variables, 2)]
            strongest = max(pairs, key=lambda pair: abs(pair.r))
            labels = {variable.key: variable.label for variable in variables}
            description = (
                f"{lead} 대각선은 구별 지수의 분포이고 나머지는 두 지표의 관계입니다. "
                f"{_with_and(labels[strongest.x_key])} {labels[strongest.y_key]}의 상관계수는 {strongest.r:+.2f}입니다."
            )
            groups.append(
                CorrelationGroupModel(
                    key=key,
                    title=title,
                    description=description,
                    districts=table.index.tolist(),
                    variables=variables,
                    pairs=pairs,
                )
            )
        return SeoulCorrelationModel(groups=groups)

    def get_heatmap(self) -> SeoulHeatmapModel:
        """2021년 자치구 × 5대 범죄 유형의 검거율과 발생 지수 히트맵을 만듭니다."""
        # 두 번째 줄은 영문 컬럼명이라 제외합니다.
        crime = pd.read_csv(DATA_DIR / "crime.csv", skiprows=[1])
        crime = crime[crime["기준년"] == CRIME_YEAR]
        occurrence = crime.pivot_table(index="시군구", columns="범죄별", values="발생(건)", aggfunc="sum")
        arrest = crime.pivot_table(index="시군구", columns="범죄별", values="검거(건)", aggfunc="sum")
        crime_types = occurrence.columns.tolist()

        # 검거율: 이전 연도 사건의 검거가 포함되어 100%를 넘을 수 있으므로 값은 그대로 둡니다.
        arrest_rate = arrest / occurrence.where(occurrence > 0) * 100
        total_rate = arrest.sum(axis=1) / occurrence.sum(axis=1) * 100
        arrest_rate = arrest_rate.loc[total_rate.sort_values(ascending=False).index]
        over_limit = int((arrest_rate > 100).sum().sum())

        # 발생 지수: 유형마다 가장 많이 발생한 구를 100으로 둡니다.
        occurrence_index = occurrence / occurrence.max() * 100
        occurrence_index = occurrence_index.loc[occurrence.sum(axis=1).sort_values(ascending=False).index]

        return SeoulHeatmapModel(
            groups=[
                self._heatmap(
                    "arrest_rate",
                    "유형별 검거율",
                    "전체 검거율 순으로 정렬했습니다. 단위는 %이며 색상은 100%에서 가장 밝아집니다. "
                    f"100%를 넘는 {over_limit}개 셀의 수치는 그대로 표시합니다.",
                    "검거율 (%)",
                    crime_types,
                    arrest_rate,
                ),
                self._heatmap(
                    "occurrence_index",
                    "유형별 발생 지수",
                    "전체 발생 건수 순으로 정렬했습니다. 유형마다 가장 많이 발생한 구를 100으로 둔 지수입니다.",
                    "발생 지수",
                    crime_types,
                    occurrence_index,
                ),
            ]
        )

    @staticmethod
    def _heatmap(
        key: str, title: str, description: str, legend_label: str, crime_types: list[str], table: pd.DataFrame
    ) -> HeatmapGroupModel:
        rows = [
            HeatmapRowModel(
                district=str(district),
                values=[None if pd.isna(value) else round(float(value), 1) for value in values],
            )
            for district, values in zip(table.index, table[crime_types].to_numpy())
        ]
        return HeatmapGroupModel(
            key=key,
            title=title,
            description=description,
            legend_label=legend_label,
            color_max=100,
            crime_types=crime_types,
            rows=rows,
        )

    @staticmethod
    def _read_table() -> pd.DataFrame:
        """_merged.csv와 2021년 유형별 발생 건수를 자치구 기준으로 합칩니다."""
        merged = pd.read_csv(DATA_DIR / "derived.data" / "_merged.csv", encoding="utf-8-sig", index_col="구분")
        merged = merged.rename(
            columns={
                "인구수(2025)": "population",
                "CCTV개수(2025)": "cctv_count",
                "범죄발생건수(2021)": "occurrence_count",
                "인구1만명당범죄(2021)": "occurrence_per_10k",
                "검거건수(2021)": "arrest_count",
            }
        )
        merged["arrest_rate"] = merged["arrest_count"] / merged["occurrence_count"] * 100

        # 두 번째 줄은 영문 컬럼명이라 제외합니다.
        crime = pd.read_csv(DATA_DIR / "crime.csv", skiprows=[1])
        crime = crime[(crime["기준년"] == CRIME_YEAR) & crime["범죄별"].isin(CRIME_TYPES)]
        by_type = crime.pivot_table(index="시군구", columns="범죄별", values="발생(건)", aggfunc="sum")
        by_type = by_type.rename(columns=CRIME_TYPES)

        table = merged.join(by_type, how="inner")
        if len(table) != len(merged):
            raise ValueError("crime.csv와 _merged.csv의 자치구가 다릅니다.")
        return table

    @staticmethod
    def _variable(column: str, label: str, series: pd.Series) -> CorrelationVariableModel:
        values = (series / series.max()).astype(float)
        counts, edges = np.histogram(values, bins="auto")
        bins = [
            HistogramBinModel(start=round(float(edges[i]), 4), end=round(float(edges[i + 1]), 4), count=int(count))
            for i, count in enumerate(counts)
        ]
        return CorrelationVariableModel(
            key=column,
            label=label,
            values=[round(value, 4) for value in values.tolist()],
            bins=bins,
        )

    @staticmethod
    def _pair(x_variable: CorrelationVariableModel, y_variable: CorrelationVariableModel) -> CorrelationPairModel:
        """피어슨 r과 최소제곱 회귀선, 평균의 95% 신뢰구간을 구합니다."""
        x = np.array(x_variable.values)
        y = np.array(y_variable.values)
        n = len(x)
        slope, intercept = np.polyfit(x, y, 1)
        residual = y - (slope * x + intercept)
        spread = np.sqrt(np.sum(residual**2) / (n - 2))
        x_mean = x.mean()
        sxx = np.sum((x - x_mean) ** 2)
        t_value = _t_critical(n - 2)

        band = []
        for x0 in np.linspace(x.min(), x.max(), BAND_STEPS + 1):
            fitted = slope * x0 + intercept
            margin = t_value * spread * np.sqrt(1 / n + (x0 - x_mean) ** 2 / sxx)
            band.append(
                BandPointModel(x=round(float(x0), 4), lower=round(float(fitted - margin), 4), upper=round(float(fitted + margin), 4))
            )

        return CorrelationPairModel(
            x_key=x_variable.key,
            y_key=y_variable.key,
            r=round(float(np.corrcoef(x, y)[0, 1]), 4),
            slope=round(float(slope), 6),
            intercept=round(float(intercept), 6),
            band=band,
        )
