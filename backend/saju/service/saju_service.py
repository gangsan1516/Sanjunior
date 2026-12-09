from saju.model.saju_model import SajuRequest


class SajuService:
    def read_saju(self, request: SajuRequest):
        # 만세력 계산 전 단계: 입력과 관계없이 고정된 더미 결과를 반환한다.
        result = {
            "isDummy": True,
            "pillars": [
                {"position": "시주", "stem": "丁", "stemKo": "정", "branch": "未", "branchKo": "미"},
                {"position": "일주", "stem": "甲", "stemKo": "갑", "branch": "子", "branchKo": "자"},
                {"position": "월주", "stem": "己", "stemKo": "기", "branch": "卯", "branchKo": "묘"},
                {"position": "연주", "stem": "乙", "stemKo": "을", "branch": "亥", "branchKo": "해"},
            ],
            "elements": [
                {"name": "목", "count": 3},
                {"name": "화", "count": 1},
                {"name": "토", "count": 2},
                {"name": "금", "count": 0},
                {"name": "수", "count": 2},
            ],
            "summary": "나무(목) 기운이 강한 일간 甲 — 추진력이 좋고 새로운 일을 시작하는 힘이 있습니다.",
        }
        print(f"[SAJU] request={request.model_dump()} isDummy=True", flush=True)
        return result


if __name__ == "__main__":
    SajuService().read_saju(
        SajuRequest(birthDate="1995-03-15", calendar="solar", birthTime="14:30", gender="female")
    )
