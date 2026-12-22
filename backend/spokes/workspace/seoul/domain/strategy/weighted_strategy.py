from backend.spokes.workspace.seoul.domain.model.allocation_request import AllocationRequest
from backend.spokes.workspace.seoul.domain.strategy.allocation_strategy import AllocationStrategy

# 지표별 가중치입니다. 각 지표는 25개 구 합계가 1이 되도록 바꾼 뒤 더합니다.
WEIGHTS = {
    "occurrence": 0.4,  # 범죄 발생 건수
    "occurrence_per_10k": 0.3,  # 인구 1만 명당 범죄
    "unarrested_share": 0.3,  # 미검거 비율(1 - 검거율)
}


class WeightedStrategy(AllocationStrategy):
    """발생 건수 40%, 인구 1만 명당 범죄 30%, 미검거 비율 30%를 합친 점수에 비례해 나눕니다."""

    def __init__(self):
        super().__init__()

    def allocate(self, request: AllocationRequest) -> list[int]:
        districts = request.districts
        indicators = {
            "occurrence": [float(item.occurrence_count) for item in districts],
            "occurrence_per_10k": [item.occurrence_per_10k for item in districts],
            "unarrested_share": [
                max(1 - item.arrest_count / item.occurrence_count, 0.0) for item in districts
            ],
        }
        scores = [0.0] * len(districts)
        for name, values in indicators.items():
            total = sum(values)
            for i, value in enumerate(values):
                scores[i] += WEIGHTS[name] * (value / total if total else 0.0)
        return self.distribute_by_weight(scores, request)
