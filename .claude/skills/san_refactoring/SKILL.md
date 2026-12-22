---
name: san_refactoring
description: 옛 controller/model/service 구조의 backend 기능 폴더를 헥사고날+클린+DDD(san_clean) 구조로 옮긴다. 사용법 /san_refactoring backend/spokes/<feature>
argument-hint: backend/spokes/<feature>
---

# san_refactoring: 옛 구조 → 헥사고날 구조 이전

대상: `$ARGUMENTS` (`<name>` = 대상 폴더명). 프로젝트 루트에서 작업한다.

## 순서 (MUST, 건너뛰지 않는다)
1. **조사**: 대상의 `controller/`, `model/`, `service/` 파일과, 이들을 import하는 곳(`main.py` 등)을 모두 읽는다. 인자가 없거나 옛 구조 파일이 없으면 멈추고 묻는다.
2. **뼈대**: `python .claude/skills/san_refactoring/scaffold.py --target $ARGUMENTS` 실행. 기존 파일은 보존된다.
3. **이전** (동작·API 경로·응답 필드·에러 코드는 그대로 유지한다):
   | 옛 위치 | 새 위치 |
   |---|---|
   | `controller/*_controller.py` | `adapter/inbound/api/v1/router/*_router.py` (컨트롤러 하나당 라우터 하나, `router` 변수명 유지) |
   | `model/*_model.py` (Pydantic 요청·응답) | `adapter/inbound/api/v1/schema/<name>_schema.py` |
   | `service/*_service.py` 비즈니스 로직 | `use_cases/interactors/<name>_interactor.py` (`<Name>Interactor`) |
   | 외부 시스템 호출(Supabase, HTTP API 등) | `adapter/outbound/repository/<system>_<name>_repository.py` |
   | 외부 호출 인터페이스 | `use_cases/ports/<name>_repository_port.py` (ABC) |
   - 라우터는 요청 검증·interactor 호출·HTTP 에러 변환만 한다.
   - interactor는 port에만 의존하고, 기본 구현으로 outbound repository를 주입한다.
   - 이번 단계에서 쓰지 않는 뼈대 파일은 그대로 둔다.
4. **연결**: 옛 경로를 import하던 곳(`backend/main.py` 등)을 새 경로로 바꾼다.
5. **정리**: 옛 `controller/`, `model/`, `service/` 파일과 폴더를 지운다. 다른 곳에서 아직 import하면 지우지 말고 보고한다.
6. **검증**: 루트에서 conda `venv`로 `python -c "import backend.main"`과 대상 라우터 import를 확인하고, 라우트 목록(경로·메서드)이 이전 전과 같은지 비교한다.

## 보고
옮긴 파일 대응표, 바꾼 import, 지운 파일, 검증 결과(못 한 항목은 사유)를 짧게 보고한다.
