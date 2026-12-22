import math
from pathlib import Path

import numpy as np
import pandas as pd

from backend.spokes.workspace.seoul.domain.builder.allocation_builder import AllocationBuilder
from backend.spokes.workspace.seoul.domain.model.allocation_request import AllocationRequest
from backend.spokes.workspace.seoul.domain.model.allocation_result import AllocationResult, DistrictAllocation
from backend.spokes.workspace.seoul.domain.model.allocation_session import AllocationSession
from backend.spokes.workspace.seoul.domain.model.seoul_model import SeoulModel
from backend.spokes.workspace.seoul.domain.strategy.allocation_strategy import AllocationStrategy
from backend.spokes.workspace.seoul.domain.strategy.equal_strategy import EqualStrategy
from backend.spokes.workspace.seoul.domain.strategy.genetic_strategy import GeneticStrategy
from backend.spokes.workspace.seoul.domain.strategy.greedy_strategy import GreedyStrategy
from backend.spokes.workspace.seoul.domain.strategy.integer_programming_strategy import IntegerProgrammingStrategy
from backend.spokes.workspace.seoul.domain.strategy.proportional_strategy import ProportionalStrategy
from backend.spokes.workspace.seoul.domain.strategy.weighted_strategy import WeightedStrategy

MERGED_PATH = Path(__file__).resolve().parents[1] / "data" / "derived.data" / "_merged.csv"

# _merged.csv 컬럼 → SeoulModel 프로퍼티입니다.
MERGED_COLUMNS = {
    "구분": "district",
    "인구수(2025)": "population",
    "CCTV개수(2025)": "cctv_count",
    "범죄발생건수(2021)": "occurrence_count",
    "인구1만명당범죄(2021)": "occurrence_per_10k",
    "검거건수(2021)": "arrest_count",
    "경찰서위도": "station_latitude",
    "경찰서경도": "station_longitude",
}

OBJECTIVE = "maximize_arrest_rate"

# 화면의 배분 전략 값 → Strategy 클래스입니다.
STRATEGIES: dict[str, type[AllocationStrategy]] = {
    "equal": EqualStrategy,
    "proportional": ProportionalStrategy,
    "weighted": WeightedStrategy,
    "greedy": GreedyStrategy,
    "integer_programming": IntegerProgrammingStrategy,
    "genetic": GeneticStrategy,
}


class SeoulService:
    """서울 CCTV 배분 요청을 조율하는 Facade입니다.

    화면에서 진행 바를 움직여 조건을 바꾸고 전송 버튼을 누르면, 컨트롤러가 받은 세션 값을
    파라미터로 넘깁니다. 서비스는 그 값을 AllocationBuilder로 AllocationRequest의 프로퍼티에 담고,
    마지막으로 받은 요청을 allocation_request 프로퍼티로 보관합니다.
    """

    def __init__(self):
        self._districts: list[SeoulModel] = []
        self._allocation_request: AllocationRequest | None = None

    @property
    def districts(self) -> list[SeoulModel]:
        """_merged.csv의 25개 자치구입니다. 처음 읽을 때 한 번만 파일을 엽니다."""
        if not self._districts:
            self._districts = self._read_districts()
        return self._districts

    @property
    def allocation_request(self) -> AllocationRequest | None:
        """마지막으로 전송된 세션의 배분 조건입니다. 아직 전송이 없으면 None입니다."""
        return self._allocation_request

    def apply_session(
        self,
        year: int,
        total_cctv: int,
        minimum_per_district: int,
        maximum_per_district: int,
        objective: str,
    ) -> AllocationRequest:
        """전송된 세션 값을 배분 조건 프로퍼티로 만듭니다. 값이 맞지 않으면 ValueError를 발생시킵니다."""
        self._allocation_request = (
            AllocationBuilder()
            .set_year(year)
            .set_total_cctv(total_cctv)
            .set_minimum_per_district(minimum_per_district)
            .set_maximum_per_district(maximum_per_district)
            .set_objective(objective)
            .set_districts(self.districts)
            .build()
        )
        return self._allocation_request

    def optimize_arrest_rate(self, session: AllocationSession) -> AllocationResult:
        """전송된 세션의 배분 전략으로 구별 신규 CCTV 대수를 정하고 예상 검거율을 계산합니다.

        가정(실습용 추정): 25개 구의 검거율(%)을 ln(인구 1천 명당 CCTV)에 회귀한 기울기 b만큼,
        자치구 i에 x대를 더하면 검거율이 b × ln((c_i + x) / c_i) 오릅니다. (c_i는 현재 CCTV 대수)
        서울 전체 검거율은 구별 발생 건수로 가중 평균합니다. 탐욕·정수계획·유전 전략은 이 값을 최대화하고,
        균등·비례·가중치 전략은 각자의 규칙으로 나눈 뒤 같은 기준으로 예상 검거율을 보여 줍니다.
        """
        strategy_class = STRATEGIES.get(session.strategy)
        if strategy_class is None:
            raise ValueError("알 수 없는 배분 전략입니다.")

        request = self.apply_session(
            year=session.year,
            total_cctv=session.total_cctv,
            minimum_per_district=session.minimum_per_district,
            maximum_per_district=session.maximum_per_district,
            objective=OBJECTIVE,
        )
        districts = request.districts
        count = len(districts)
        if request.minimum_per_district * count > request.total_cctv:
            raise ValueError(f"자치구별 최소 대수 × {count}개 구가 신규 설치 목표보다 많습니다.")
        if request.maximum_per_district * count < request.total_cctv:
            raise ValueError(f"자치구별 최대 대수 × {count}개 구로는 신규 설치 목표를 채울 수 없습니다.")

        rates = np.array([item.arrest_count / item.occurrence_count * 100 for item in districts])
        density = np.log(np.array([item.cctv_count / item.population * 1000 for item in districts]))
        effect = float(np.polyfit(density, rates, 1)[0])
        if effect <= 0:
            raise ValueError("CCTV가 늘수록 검거율이 오르는 관계가 자료에서 나타나지 않아 배분할 수 없습니다.")

        allocated = strategy_class().allocate(request)
        if sum(allocated) != request.total_cctv:
            raise ValueError("배분 합계가 신규 설치 목표와 다릅니다.")

        expected = [
            rates[i] + effect * math.log((item.cctv_count + allocated[i]) / item.cctv_count)
            for i, item in enumerate(districts)
        ]
        occurrences = np.array([item.occurrence_count for item in districts])
        allocations = [
            DistrictAllocation(
                district=item.district,
                allocated_cctv=allocated[i],
                current_cctv=item.cctv_count,
                arrest_rate=round(float(rates[i]), 2),
                expected_arrest_rate=round(float(expected[i]), 2),
            )
            for i, item in enumerate(districts)
        ]
        allocations.sort(key=lambda item: (-item.allocated_cctv, item.district))
        return AllocationResult(
            year=request.year,
            total_cctv=request.total_cctv,
            minimum_per_district=request.minimum_per_district,
            maximum_per_district=request.maximum_per_district,
            strategy=session.strategy,
            objective=request.objective,
            arrest_effect=round(effect, 4),
            current_arrest_rate=round(float(np.average(rates, weights=occurrences)), 2),
            expected_arrest_rate=round(float(np.average(expected, weights=occurrences)), 2),
            allocations=allocations,
        )

    @staticmethod
    def _read_districts() -> list[SeoulModel]:
        """_merged.csv 한 행을 SeoulModel 하나로 바꿉니다."""
        table = pd.read_csv(MERGED_PATH, encoding="utf-8-sig")
        missing = set(MERGED_COLUMNS) - set(table.columns)
        if missing:
            raise KeyError(f"_merged.csv에 컬럼이 없습니다: {', '.join(sorted(missing))}")

        districts = []
        for row in table[list(MERGED_COLUMNS)].to_dict("records"):
            district = SeoulModel()
            district.district = str(row["구분"])
            district.population = int(row["인구수(2025)"])
            district.cctv_count = int(row["CCTV개수(2025)"])
            district.occurrence_count = int(row["범죄발생건수(2021)"])
            district.occurrence_per_10k = float(row["인구1만명당범죄(2021)"])
            district.arrest_count = int(row["검거건수(2021)"])
            district.station_latitude = float(row["경찰서위도"])
            district.station_longitude = float(row["경찰서경도"])
            districts.append(district)
        return districts
