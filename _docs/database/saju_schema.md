# 사주 스키마 (출생 정보 입력)

사주 API가 주고받는 JSON의 모양입니다. 코드는 `backend/spokes/guest/persona/adapter/inbound/api/v1/schema/saju_schema.py`에 있습니다.
API 주소와 라우터는 아직 없습니다.

## 요청: `SajuRequest`

| 필드 | 타입 | 필수 | null | 형식 | 설명 |
|---|---|---|---|---|---|
| `name` | string | O | X | | 이름 |
| `birth_date` | string | O | X | `YYYY-MM-DD` | 생년월일. 음력이면 음력 날짜 그대로 |
| `birth_time` | string | O | O | `HH:MM` | 태어난 시간. 모르면 `null` |
| `calendar_type` | string | O | X | `SOLAR`, `LUNAR` | 양력, 음력 |
| `is_leap_month` | boolean | O | X | `true`, `false` | 음력 윤달인지. 양력이면 `false` |
| `gender` | string | O | X | `M`, `F` | 남, 여 |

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

`birth_time`은 시간을 몰라도 빼지 말고 `null`로 보내야 합니다.

## 응답: `SajuResponse`

요청의 6개 필드에 아래 2개가 더해집니다. 저장하기 전에는 둘 다 `null`입니다.

| 필드 | 타입 | null | 설명 |
|---|---|---|---|
| `profile_id` | integer | O | 출생 정보 번호 |
| `created_at` | string (ISO 8601 날짜·시각) | O | 저장한 시각 |

```json
{
  "name": "홍길동",
  "birth_date": "1995-03-15",
  "birth_time": null,
  "calendar_type": "LUNAR",
  "is_leap_month": false,
  "gender": "M",
  "profile_id": null,
  "created_at": null
}
```

## 어디서 무엇을 검사하나

| 검사 | 하는 곳 | 틀리면 |
|---|---|---|
| 필드가 빠짐, 타입이나 형식이 다름 | 스키마 | HTTP 422 |
| 실제로 없는 날짜, 미래의 양력 날짜, 1900년 이전, 양력인데 윤달, `24:00`, 이름이 비었거나 50자 초과 | VO | `ValueError` (라우터에서 422로 바꿔야 함) |

그래서 `1995-02-30`이나 `24:00`은 스키마를 통과하고 VO에서 걸립니다.

## 코드 구조

`SajuRequest`는 `CreateBirthProfileRequest`를, `SajuResponse`는 `BirthProfileResponse`를 이어받습니다. 필드를 바꾸려면 `use_cases/dtos/`의 DTO를 고치면 됩니다.

## 주의

이름과 생년월일을 로그나 오류 메시지에 남기지 않기로 했습니다. FastAPI의 기본 422 응답에는 입력값(`input`)이 들어가니 라우터에서 빼 주세요.
