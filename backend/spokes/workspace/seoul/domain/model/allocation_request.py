from backend.spokes.workspace.seoul.domain.model.seoul_model import SeoulModel


class AllocationRequest:
    """CCTV 배분 조건입니다. AllocationBuilder로 만듭니다."""

    def __init__(self):
        self._year: int = 0
        self._total_cctv: int = 0
        self._minimum_per_district: int = 0
        self._maximum_per_district: int = 0
        self._objective: str = ""
        self._districts: list[SeoulModel] = []

    @property
    def year(self) -> int:
        return self._year

    @year.setter
    def year(self, year: int) -> None:
        self._year = year

    @property
    def total_cctv(self) -> int:
        return self._total_cctv

    @total_cctv.setter
    def total_cctv(self, total_cctv: int) -> None:
        self._total_cctv = total_cctv

    @property
    def minimum_per_district(self) -> int:
        return self._minimum_per_district

    @minimum_per_district.setter
    def minimum_per_district(self, minimum_per_district: int) -> None:
        self._minimum_per_district = minimum_per_district

    @property
    def maximum_per_district(self) -> int:
        return self._maximum_per_district

    @maximum_per_district.setter
    def maximum_per_district(self, maximum_per_district: int) -> None:
        self._maximum_per_district = maximum_per_district

    @property
    def objective(self) -> str:
        return self._objective

    @objective.setter
    def objective(self, objective: str) -> None:
        self._objective = objective

    @property
    def districts(self) -> list[SeoulModel]:
        return self._districts

    @districts.setter
    def districts(self, districts: list[SeoulModel]) -> None:
        self._districts = districts
