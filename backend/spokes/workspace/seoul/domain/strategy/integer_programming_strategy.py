from backend.spokes.workspace.seoul.domain.model.allocation_request import AllocationRequest
from backend.spokes.workspace.seoul.domain.strategy.allocation_strategy import AllocationStrategy


class IntegerProgrammingStrategy(AllocationStrategy):
    """정수계획 모델을 그대로 풉니다.

        maximize   Σ 발생_i × ln((c_i + x_i) / c_i)
        subject to Σ x_i = 총 대수,  최소 ≤ x_i ≤ 최대,  x_i는 정수

    목적함수가 구마다 나뉘고 오목하므로, x_i를 '최소 대수 + 한 대씩 추가'로 쪼개면 각 추가분의
    효과는 뒤로 갈수록 작아집니다. 따라서 모든 구의 추가분 효과를 한꺼번에 모아 큰 것부터 남은 대수만큼
    고르면 정수 최적해가 됩니다. 별도 솔버 라이브러리 없이 이 성질로 정확한 해를 구합니다.
    """

    def __init__(self):
        super().__init__()

    def allocate(self, request: AllocationRequest) -> list[int]:
        districts = request.districts
        minimum, maximum = request.minimum_per_district, request.maximum_per_district
        candidates = [
            (self.marginal_gain(item, units), i)
            for i, item in enumerate(districts)
            for units in range(minimum, maximum)
        ]
        candidates.sort(key=lambda candidate: (-candidate[0], candidate[1]))

        allocated = [minimum] * len(districts)
        for _, i in candidates[: request.total_cctv - minimum * len(districts)]:
            allocated[i] += 1
        return allocated
