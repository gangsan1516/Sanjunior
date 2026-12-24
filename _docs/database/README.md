# 사주 "출생 정보 입력" 전달 자료

사주 서비스의 출생 정보 입력에 쓸 VO, Entity, DTO입니다. SQL과 ORM 없이 만들었고, 새로 설치할 패키지는 없습니다.
(Python 3.11 이상, Pydantic 2)

## 넣는 방법
이 폴더의 `backend/`를 프로젝트의 `backend/`에 그대로 겹쳐 복사하면 됩니다. 새 파일 8개만 들어 있고, 기존 `saju_*` 파일은 건드리지 않습니다.

## 파일
| 종류 | 파일 | 하는 일 |
|---|---|---|
| VO | `domain/vos/calendar_type.py` | `SOLAR`(양력), `LUNAR`(음력) |
| VO | `domain/vos/gender.py` | `M`, `F` |
| VO | `domain/vos/person_name.py` | 앞뒤 공백을 뺀 1~50자 이름 |
| VO | `domain/vos/birth_date.py` | 생년월일, 양력/음력, 윤달 |
| VO | `domain/vos/birth_time.py` | 00:00~23:59 |
| Entity | `domain/entities/birth_profile.py` | 출생 정보. `profile_id`가 같으면 같은 정보로 봅니다 |
| DTO | `use_cases/dtos/create_birth_profile_request.py` | 요청 6개 필드의 형식 검사 |
| DTO | `use_cases/dtos/birth_profile_response.py` | 응답. 요청 6개 필드 + `profile_id`, `created_at` |

경로는 모두 `backend/spokes/guest/persona/` 아래입니다.

## 요청 JSON (팀 확정 규격)
```json
{
  "name": "홍길동",
  "birth_date": "1995-03-15",
  "birth_time": "14:30",
  "calendar_type": "LUNAR",
  "is_leap_month": false,
  "gender": "M"
}
```
- 6개 필드를 모두 보내야 합니다. 태어난 시간을 모르면 `birth_time`에 `null`을 보냅니다.
- 응답은 여기에 `profile_id`, `created_at`이 붙고, 저장하기 전에는 둘 다 `null`입니다.

## 검사 규칙
DTO는 형식(필수 여부, 타입, `YYYY-MM-DD`, `HH:MM`)만, VO는 업무 규칙을 검사합니다. VO는 규칙에 어긋나면 `ValueError`를 냅니다.

| 입력 | 결과 |
|---|---|
| 정상 양력 날짜 | 성공 |
| 양력 2월 30일 | 실패 |
| 음력 2월 30일 | 성공 |
| 음력 31일 | 실패 |
| 양력 + 윤달 `true` | 실패 |
| 음력 + 윤달 `true` | 성공 |
| `birth_time`이 `null` | 성공 |
| `24:00` | 실패 (DTO는 통과, VO에서 실패) |
| 공백뿐인 이름 | 실패 |
| 내일 이후의 양력 날짜 | 실패 (서울 시각 기준) |
| 1900년 이전 | 실패 |

## 쓰는 예
```python
year, month, day = map(int, request.birth_date.split("-"))
profile = BirthProfile(
    name=PersonName(request.name),
    birth_date=BirthDate(year, month, day, request.calendar_type, request.is_leap_month),
    birth_time=BirthTime(*map(int, request.birth_time.split(":"))) if request.birth_time else None,
    gender=request.gender,
)
```

## 이어서 할 일
1. 요청 DTO → Entity, Entity → 응답 DTO 매퍼 만들기 (위 예시 참고)
2. 라우터와 연결하기. VO의 `ValueError`는 HTTP 422로 바꿔 돌려주세요.
3. 만세력 변환 단계에서 그해에 그 윤달이나 음력 30일이 실제로 있었는지 검증하기. 지금은 검사하지 않습니다.

## 주의
- 이름과 생년월일을 로그나 오류 메시지에 남기지 않기로 했습니다. VO와 DTO에는 막아 두었지만, FastAPI의 기본 422 응답에는 입력값(`input`)이 그대로 들어가니 라우터에서 빼 주세요.
- `user_id`와 `birth_location`은 넣지 않기로 했습니다.
