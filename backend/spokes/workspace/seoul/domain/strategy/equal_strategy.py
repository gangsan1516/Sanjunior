from backend.spokes.workspace.seoul.domain.model.allocation_request import AllocationRequest
from backend.spokes.workspace.seoul.domain.strategy.allocation_strategy import AllocationStrategy


class EqualStrategy(AllocationStrategy):
    """25개 구에 같은 대수를 나눕니다. 나누어떨어지지 않는 나머지는 자치구 순서대로 한 대씩 더합니다."""

    def __init__(self):
        super().__init__()

    def allocate(self, request: AllocationRequest) -> list[int]:
        return self.distribute_by_weight([1.0] * len(request.districts), request)
