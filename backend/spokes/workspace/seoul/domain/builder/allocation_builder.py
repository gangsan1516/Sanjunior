from backend.spokes.workspace.seoul.domain.model.allocation_request import AllocationRequest
from backend.spokes.workspace.seoul.domain.model.seoul_model import SeoulModel


class AllocationBuilder:
    """CCTV 배분 조건을 한 단계씩 설정해 AllocationRequest로 묶는 빌더입니다.

    request = (
        AllocationBuilder()
        .set_year(2027)
        .set_total_cctv(1000)
        .set_minimum_per_district(10)
        .set_maximum_per_district(150)
        .set_objective("maximize_demand_coverage")
        .set_districts(districts)
        .build()
    )

    예산·자치구별 한도·형평성 같은 배분 가능 여부는 handler에서 검증하고,
    빌더는 요청에 필요한 값이 모두 채워졌는지만 확인합니다.
    """

    def __init__(self):
        self._request = AllocationRequest()

    def set_year(self, year: int) -> "AllocationBuilder":
        self._request.year = year
        return self

    def set_total_cctv(self, total_cctv: int) -> "AllocationBuilder":
        self._request.total_cctv = total_cctv
        return self

    def set_minimum_per_district(self, minimum_per_district: int) -> "AllocationBuilder":
        self._request.minimum_per_district = minimum_per_district
        return self

    def set_maximum_per_district(self, maximum_per_district: int) -> "AllocationBuilder":
        self._request.maximum_per_district = maximum_per_district
        return self

    def set_objective(self, objective: str) -> "AllocationBuilder":
        self._request.objective = objective
        return self

    def set_districts(self, districts: list[SeoulModel]) -> "AllocationBuilder":
        self._request.districts = districts
        return self

    def build(self) -> AllocationRequest:
        """설정하지 않은 값이 있거나 최소 대수가 최대 대수보다 크면 ValueError를 발생시킵니다."""
        request = self._request
        missing = [
            name
            for name, value in [
                ("year", request.year),
                ("total_cctv", request.total_cctv),
                ("maximum_per_district", request.maximum_per_district),
                ("objective", request.objective),
                ("districts", request.districts),
            ]
            if not value
        ]
        if missing:
            raise ValueError(f"배분 조건이 설정되지 않았습니다: {', '.join(missing)}")
        if request.minimum_per_district < 0:
            raise ValueError("자치구별 최소 대수는 0 이상이어야 합니다.")
        if request.minimum_per_district > request.maximum_per_district:
            raise ValueError("자치구별 최소 대수가 최대 대수보다 큽니다.")
        return request
