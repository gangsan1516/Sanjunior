---
name: san-clean
description: 사용자가 미리 만든 backend 기능 폴더에 헥사고날+클린+DDD(titanic/seoul 패턴) 폴더·파일 뼈대를 생성한다. 사용법 /san-clean backend/spokes/abc
argument-hint: backend/spokes/<feature>
---

# san-clean: 기능 폴더 스캐폴딩

인자로 받은 경로(`$ARGUMENTS`)에 아래 명령 하나만 실행한다. 프로젝트 루트에서 실행한다.

```
python .claude/skills/san_clean/scripts/scaffold.py --target $ARGUMENTS
```

## 필수 규칙 (MUST)
- 인자가 없으면 실행하지 말고 경로를 묻는다(MUST).
- 대상 폴더는 사용자가 직접 만든다. 없으면 스크립트가 실패하며, 대신 만들지 말고 사용자에게 알린다(MUST).
- 대상은 `backend/` 아래 snake_case 폴더여야 한다.
- 기존 파일은 절대 수정·덮어쓰지 않는다(스크립트가 SKIPPED로 보존).
- 생성 후 CREATED/SKIPPED 개수를 짧게 보고한다.

## 생성 구조 (`<name>` = 대상 폴더명)
```
<name>/
  adapter/inbound/agent/        <name>_agent_controller, <name>_agent_presenter, <name>_intent_keywords
  adapter/inbound/api/v1/       presenter/<name>_presenter, router/<name>_router,
                                schema/<name>_schema, view_model/<name>_view_model
  adapter/outbound/             mappers/<name>_mapper, orm/<name>_orm, repository/supabase_<name>_repository
  domain/                       constants/, entities/<name>_entity, strategies/, vos/
  use_cases/                    dtos/<name>_input_dto, <name>_output_dto, interactors/<name>_interactor,
                                ports/<name>_input_port, <name>_output_port, <name>_repository_port
  tests/
```
- `backend/`부터 대상까지, 그리고 모든 하위 폴더에 빈 `__init__.py`를 만든다.
- 각 모듈 파일에는 파일명을 PascalCase로 바꾼 클래스와 `__init__`만 둔다. 예: `abc_input_dto.py` → `class AbcInputDto:`
