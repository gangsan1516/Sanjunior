
class passenger:

    def __init__(
        self,
        passenger_id: int,
        survived: int | None,
        pclass: int,
        name: str,
        gender: str,
        age: float | None,
        sib_sp: int,
        parch: int,
        ticket: str,
        fare: float | None,
        cabin: str | None,
        embarked: str | None,
    ):
        self.passenger_id = passenger_id
        self.survived = survived
        self.pclass = pclass
        self.name = name
        self.gender = gender
        self.age = age
        self.sib_sp = sib_sp
        self.parch = parch
        self.ticket = ticket
        self.fare = fare
        self.cabin = cabin
        self.embarked = embarked

    def encode_gender(self) -> int:
        """gender를 숫자로 인코딩합니다. male은 1, female은 2를 반환합니다."""
        gender_codes = {"male": 1, "female": 2}
        if self.gender not in gender_codes:
            raise ValueError(f"알 수 없는 gender 값입니다: {self.gender}")
        return gender_codes[self.gender]

    def encode_embarked(self) -> int:
        """embarked를 숫자로 인코딩합니다. S는 1, C는 2, Q는 3을 반환합니다.

        embarked가 없으면 S 항구로 보고 1을 반환합니다.
        """
        embarked_codes = {"S": 1, "C": 2, "Q": 3}
        if self.embarked is None:
            return embarked_codes["S"]
        if self.embarked not in embarked_codes:
            raise ValueError(f"알 수 없는 embarked 값입니다: {self.embarked}")
        return embarked_codes[self.embarked]

    def encode_fare(self) -> int:
        """fare를 금액 범위 3등분으로 인코딩합니다. 상은 1, 중은 2, 하는 3을 반환합니다.

        fare가 없으면 가장 싼 구간으로 보고 3을 반환합니다.
        """
        # train.csv fare 범위(0 ~ 512.3292)를 같은 폭으로 3등분한 경계값입니다.
        fare_max = 512.3292
        lower_bound = fare_max / 3
        upper_bound = fare_max * 2 / 3
        if self.fare is None:
            return 3
        if self.fare > upper_bound:
            return 1
        if self.fare > lower_bound:
            return 2
        return 3

    def encode_age(self) -> int:
        """age를 5구간으로 인코딩합니다.

        나이 모름(값 없음) 0, 유아기(12세 이하) 1, 청소년기(19세 이하) 2,
        청년(39세 이하) 3, 중년(59세 이하) 4, 노년(60세 이상) 5를 반환합니다.
        """
        if self.age is None:
            return 0
        if self.age <= 12:
            return 1
        if self.age <= 19:
            return 2
        if self.age <= 39:
            return 3
        if self.age <= 59:
            return 4
        return 5

    def encode_title(self) -> int:
        """name에서 타이틀(쉼표 뒤, 마침표 앞)을 추출해 7그룹으로 인코딩합니다.

        Mr 1, Miss(Mlle, Ms 포함) 2, Mrs(Mme 포함) 3, Master 4,
        성직자(Rev) 5, 의사·군인(Dr, Col, Major, Capt) 6,
        귀족(Sir, Lady, the Countess, Don, Dona, Jonkheer) 7을 반환합니다.
        """
        title_codes = {
            "Mr": 1,
            "Miss": 2, "Mlle": 2, "Ms": 2,
            "Mrs": 3, "Mme": 3,
            "Master": 4,
            "Rev": 5,
            "Dr": 6, "Col": 6, "Major": 6, "Capt": 6,
            "Sir": 7, "Lady": 7, "the Countess": 7,
            "Don": 7, "Dona": 7, "Jonkheer": 7,
        }
        _, _, rest = self.name.partition(",")
        title = rest.split(".", 1)[0].strip()
        if title not in title_codes:
            raise ValueError(f"알 수 없는 title 값입니다: {title}")
        return title_codes[title]

