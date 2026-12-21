class SeoulModel:
    """_merged.csv 한 행(자치구 한 곳)의 지표입니다.

    CSV 컬럼과 프로퍼티는 다음과 같이 대응합니다.
    구분 → district, 인구수(2025) → population, CCTV개수(2025) → cctv_count,
    범죄발생건수(2021) → occurrence_count, 인구1만명당범죄(2021) → occurrence_per_10k,
    검거건수(2021) → arrest_count, 경찰서위도 → station_latitude, 경찰서경도 → station_longitude
    """

    def __init__(self):
        self._district: str = ""
        self._population: int = 0
        self._cctv_count: int = 0
        self._occurrence_count: int = 0
        self._occurrence_per_10k: float = 0.0
        self._arrest_count: int = 0
        self._station_latitude: float = 0.0
        self._station_longitude: float = 0.0

    @property
    def district(self) -> str:
        return self._district

    @district.setter
    def district(self, district: str) -> None:
        self._district = district

    @property
    def population(self) -> int:
        return self._population

    @population.setter
    def population(self, population: int) -> None:
        self._population = population

    @property
    def cctv_count(self) -> int:
        return self._cctv_count

    @cctv_count.setter
    def cctv_count(self, cctv_count: int) -> None:
        self._cctv_count = cctv_count

    @property
    def occurrence_count(self) -> int:
        return self._occurrence_count

    @occurrence_count.setter
    def occurrence_count(self, occurrence_count: int) -> None:
        self._occurrence_count = occurrence_count

    @property
    def occurrence_per_10k(self) -> float:
        return self._occurrence_per_10k

    @occurrence_per_10k.setter
    def occurrence_per_10k(self, occurrence_per_10k: float) -> None:
        self._occurrence_per_10k = occurrence_per_10k

    @property
    def arrest_count(self) -> int:
        return self._arrest_count

    @arrest_count.setter
    def arrest_count(self, arrest_count: int) -> None:
        self._arrest_count = arrest_count

    @property
    def station_latitude(self) -> float:
        return self._station_latitude

    @station_latitude.setter
    def station_latitude(self, station_latitude: float) -> None:
        self._station_latitude = station_latitude

    @property
    def station_longitude(self) -> float:
        return self._station_longitude

    @station_longitude.setter
    def station_longitude(self, station_longitude: float) -> None:
        self._station_longitude = station_longitude
