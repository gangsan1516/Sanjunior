import math
from abc import ABC, abstractmethod

from backend.spokes.workspace.seoul.domain.model.allocation_request import AllocationRequest
from backend.spokes.workspace.seoul.domain.model.seoul_model import SeoulModel


class AllocationStrategy(ABC):
    """구별 신규 CCTV 대수를 정하는 전략의 공통 틀입니다.

    목적함수(실습용 가정): 서울 전체 예상 검거율은 Σ 발생_i × ln((c_i + x_i) / c_i)에 비례해 오릅니다.
    (c_i는 현재 CCTV 대수, x_i는 신규 배분 대수) 균등·비례·가중치 전략은 이 목적함수를 쓰지 않고
    정해진 규칙으로 나누며, 탐욕·정수계획·유전 전략은 이 값을 최대화합니다.
    """

    def __init__(self):
        pass

    @abstractmethod
    def allocate(self, request: AllocationRequest) -> list[int]:
        """request.districts와 같은 순서의 신규 배분 대수를 반환합니다."""

    @staticmethod
    def marginal_gain(district: SeoulModel, allocated: int) -> float:
        """이미 allocated대를 받은 구에 한 대를 더 줄 때 늘어나는 목적함수 값입니다."""
        current = district.cctv_count + allocated
        return district.occurrence_count * math.log((current + 1) / current)

    @staticmethod
    def score(districts: list[SeoulModel], allocated: list[int]) -> float:
        """배분안 전체의 목적함수 값입니다."""
        return sum(
            item.occurrence_count * math.log((item.cctv_count + count) / item.cctv_count)
            for item, count in zip(districts, allocated)
        )

    @staticmethod
    def distribute_by_weight(weights: list[float], request: AllocationRequest) -> list[int]:
        """최소·최대 대수를 지키며 남은 대수를 가중치 비율대로 정수로 나눕니다.

        최대에 닿은 구는 빼고 나머지 구끼리 다시 나누는 과정을 반복한 뒤, 소수점 아래가 큰 구부터
        한 대씩 더해 합계를 맞춥니다(최대 잔여법).
        """
        count = len(weights)
        minimum, maximum = request.minimum_per_district, request.maximum_per_district
        shares = [float(minimum)] * count
        remaining = float(request.total_cctv - minimum * count)
        open_indexes = set(range(count))
        while remaining > 1e-9 and open_indexes:
            weight_sum = sum(weights[i] for i in open_indexes)
            if weight_sum <= 0:
                for i in open_indexes:
                    shares[i] += remaining / len(open_indexes)
                break
            overflow = 0.0
            for i in list(open_indexes):
                shares[i] += remaining * weights[i] / weight_sum
                if shares[i] >= maximum:
                    overflow += shares[i] - maximum
                    shares[i] = maximum
                    open_indexes.discard(i)
            remaining = overflow

        allocated = [math.floor(share) for share in shares]
        leftover = request.total_cctv - sum(allocated)
        order = sorted(range(count), key=lambda i: shares[i] - allocated[i], reverse=True)
        for i in order:
            if leftover == 0:
                break
            if allocated[i] < maximum:
                allocated[i] += 1
                leftover -= 1
        return allocated
