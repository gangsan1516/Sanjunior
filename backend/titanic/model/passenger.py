from pydantic import BaseModel


class Passenger(BaseModel):
    """CSV 승객 한 명의 원본 데이터입니다. 결측치는 None이며 프론트엔드 TitanicPassenger 타입과 동일합니다."""

    passenger_id: int
    # test.csv에는 정답이 없어 None입니다.
    survived: int | None
    pclass: int
    name: str
    gender: str
    age: float | None
    sib_sp: int
    parch: int
    ticket: str
    fare: float | None
    cabin: str | None
    embarked: str | None
