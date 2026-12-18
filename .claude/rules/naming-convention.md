# 파일·클래스 이름 규칙

- 파일명은 snake_case로 짓는다. 예: `allocation_builder.py`
- `controller` 폴더의 파일을 제외한 새 파이썬 파일은 만들 때 바로 파일명을 PascalCase로 바꾼 클래스를 하나 넣는다. 예: `allocation_builder.py` → `class AllocationBuilder`
- 클래스에는 기본으로 `__init__`만 두고 본문은 `pass`로 한다. `class` 줄 다음에 빈 줄을 하나 두고 `def`를 쓴다.

```python
class AllocationBuilder:

    def __init__(self):
        pass
```

- 그 외의 코드는 사용자가 승인할 때만 추가한다.
- 이 규칙은 .claude/hooks/naming_convention.py 훅(.claude/settings.json)이 자동으로 적용한다.

## 추천 질문 자동 승인

- 이 규칙과 관련된 작업 중 추천안(Recommended)이 있는 질문은 사용자에게 묻지 않고 yes로 보고 추천안대로 진행한다.
  - 예: 훅으로 자동 적용할지, 빈 파일에 클래스를 채울지, 규칙 파일에 설명을 추가할지
- 진행한 뒤 어떤 추천안을 골랐는지 결과 보고에 한 줄로 적는다.
- 추천안이 없는 질문, 기존 코드를 지우거나 덮어쓰는 작업, 클래스 뼈대 외의 코드 추가는 지금처럼 먼저 묻는다.
