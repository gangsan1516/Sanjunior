from backend.spokes.workspace.seoul.domain.model.allocation_request import AllocationRequest
from backend.spokes.workspace.seoul.domain.strategy.allocation_strategy import AllocationStrategy


class ProportionalStrategy(AllocationStrategy):
    """구별 5대 범죄 발생 건수(2021)에 비례해 나눕니다."""

    def __init__(self):
        super().__init__()

    def allocate(self, request: AllocationRequest) -> list[int]:
        weights = [float(item.occurrence_count) for item in request.districts]
        return self.distribute_by_weight(weights, request)
