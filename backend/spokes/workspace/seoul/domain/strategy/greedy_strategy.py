import heapq

from backend.spokes.workspace.seoul.domain.model.allocation_request import AllocationRequest
from backend.spokes.workspace.seoul.domain.strategy.allocation_strategy import AllocationStrategy


class GreedyStrategy(AllocationStrategy):
    """한 대씩, 그 순간 목적함수가 가장 많이 늘어나는 구에 배분합니다."""

    def __init__(self):
        super().__init__()

    def allocate(self, request: AllocationRequest) -> list[int]:
        districts = request.districts
        maximum = request.maximum_per_district
        allocated = [request.minimum_per_district] * len(districts)

        # 추가 효과가 큰 구부터 꺼내도록 음수로 넣습니다. 같으면 원래 순서를 따릅니다.
        heap = [
            (-self.marginal_gain(item, allocated[i]), i)
            for i, item in enumerate(districts)
            if allocated[i] < maximum
        ]
        heapq.heapify(heap)
        for _ in range(request.total_cctv - sum(allocated)):
            _, i = heapq.heappop(heap)
            allocated[i] += 1
            if allocated[i] < maximum:
                heapq.heappush(heap, (-self.marginal_gain(districts[i], allocated[i]), i))
        return allocated
