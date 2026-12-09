# AGENTS.md — 프로젝트 하네스 & 카파시 코딩 규칙

> 이 문서는 `dong` 프로젝트에서 작업하는 모든 에이전트가 반드시 준수해야 하는 아키텍처 경계와 작업 규율(Karpathy Guidelines 기반 하네스)입니다.

---

## 1. 핵심 아키텍처 불변식 (Data Flow Harness)

**모든 데이터 입출력은 반드시 `Frontend ↔ Backend ↔ Supabase` 경로를 따른다.**

```text
[Frontend (Next.js)]  ──▶  [Backend (FastAPI)]  ──▶  [Supabase (Auth / DB)]
[Frontend (Next.js)]  ◀──  [Backend (FastAPI)]  ◀──  [Supabase (Auth / DB)]
```

### 필수 규칙
- **입력 경유:** 프론트엔드에서 입력된 모든 데이터(로그인 자격 증명, 폼 입력, 질의, 저장/수정 요청 등)는 **반드시 백엔드 API를 거쳐** Supabase로 전달해야 한다.
- **출력 경유:** Supabase의 인증 승인 결과, DB 조회 결과, 오류 상태 등 모든 출력은 **반드시 백엔드를 통해 가공·검증된 후** 프론트엔드로 반환해야 한다.
- **직접 연결 금지:** 프론트엔드(`frontend/`)에서 Supabase로 직접 요청(`@supabase/supabase-js` 호출, Supabase REST/Auth URL 직접 `fetch`, `NEXT_PUBLIC_SUPABASE_*`·`VITE_SUPABASE_*` 키 노출 등)을 작성하지 않는다.
- **Fail-Closed 원칙:** 환경변수 누락, Supabase 인증/조회 거부, 조건 불일치, 네트워크 오류가 발생하면 백엔드와 프론트엔드 모두 **무조건 실패(거부)로 처리**하고 통과시키지 않는다.
- **비밀정보 위치:** Supabase URL과 Key는 `backend/` 환경변수(`.env`)에서만 읽고 프론트엔드 번들에 포함하지 않는다.

---

## 2. 카파시 코딩 규칙 (Karpathy Guidelines)

### 1) Think Before Coding (코딩 전 사고)
- **추측하지 않는다:** 요구사항, 스키마(테이블/컬럼명), 인증 방식이 불명확하면 임의로 가정해 구현하지 말고 먼저 질문하거나 가정을 명시한다.
- **혼란을 숨기지 않는다:** 불확실한 부분을 우회하거나 임시 방편으로 통과시키지 않고 그대로 드러낸다.
- **트레이드오프 제시:** 구조적 선택지가 둘 이상이면 구현 전에 선택지와 차이를 짧게 정리해 확인한다.

### 2) Simplicity First (단순함 우선)
- **최소 구현:** 현재 요구사항을 정확히 해결하는 가장 단순한 코드만 작성한다.
- **과잉 설계 금지:** 요청하지 않은 추상화, 단일 사용 로직의 과도한 래퍼, 미래를 가정한 설정 옵션을 만들지 않는다.
- **불필요한 방어 코드 금지:** 발생 불가능한 상황까지 억지로 감싸는 중복 예외 처리나 보일러플레이트를 추가하지 않는다.

### 3) Surgical Changes (외과적 변경)
- **필요한 곳만 수정한다:** 요청과 무관한 기존 파일, 공백, 포맷팅, 코딩 스타일을 건드리지 않는다.
- **드라이브바이 리팩토링 금지:** 동작 중인 기존 코드를 "더 깔끔해 보인다"는 이유로 임의로 재작성하거나 기존 주석을 삭제하지 않는다.
- **내 부산물만 정리한다:** 기존에 있던 미사용 코드를 임의로 지우지 않고, 이번 작업으로 생긴 불필요한 변경만 정리한다.

### 4) Goal-Driven Execution (목표 기반 검증)
- **검증 가능한 목표 설정:** 구현 전 성공/실패 기준(예: 조건 불일치 시 `401` 실패 응답, 유효 시에만 승인 응답, 타입체크 및 빌드 통과)을 명확히 세운다.
- **검증 루프 완료 후 보고:** 실제 실행한 검사(타입체크, 빌드, API 호출 확인 등) 결과만 사실대로 보고하고, 실행하지 못한 검사는 미실행으로 명시한다.

---

## 3. 작업 전후 하네스 체크포인트

### 작업 전 (Pre-Flight)
1. 이 변경이 `Frontend ↔ Backend ↔ Supabase` 경계를 우회하지 않는가?
2. 모호한 테이블명·컬럼명·API 스펙을 추측으로 채우고 있지 않은가?

### 작업 후 (Post-Flight)
1. `frontend/` 코드에 Supabase URL, Key, SDK 직접 호출이 남아 있지 않은가?
2. 백엔드(`backend/`)가 입력 검증과 Supabase 승인/실패 분기를 모두 처리하고, 프론트엔드는 백엔드 응답만으로 상태를 결정하는가?
3. 변경된 diff가 요청 범위 밖의 파일·주석·포맷을 건드리지 않았는가?
4. 프론트엔드(`npm run lint && tsc --noEmit && npm run build`) 및 백엔드 동작 검증을 통과했는가?
5. 미승인 의존성·금지 라이브러리가 추가되지 않았는가? (아래 4장 기준)

---

## 4. 표준 기술 스택 & 품질 통제

### 표준 기술 스택
| 영역 | 기술 |
|---|---|
| Framework | Next.js App Router |
| Language | TypeScript |
| UI | shadcn/ui |
| CSS | Tailwind CSS |
| Global State | Zustand |
| Icon | Lucide React |
| Backend | FastAPI |
| Database / Auth | Supabase |
| Package Manager | npm |
| Linter | ESLint |

### 기존 코드 리팩터링
- 기존 React/Vite 기반 프론트엔드를 Next.js App Router 기반으로 전환한다.
- 표준 기술 스택과 일치하지 않는 기존 코드는 리팩터링한다.
- 기존 UI 컴포넌트는 shadcn/ui와 Tailwind CSS 기반으로 전환한다.
- 클라이언트 전역 상태는 Zustand로 통합한다.
- 역할이 중복되는 기존 라이브러리는 대체 후 제거한다.
- 기존 서비스의 기능과 비즈니스 로직은 유지한다.
- FastAPI를 통한 Supabase 단일 게이트웨이 구조는 반드시 유지한다.
- 본 리팩터링은 2장 3) 외과적 수정 원칙의 승인된 예외로 적용하되, 전환에 필요한 범위만 변경한다.

### 의존성 통제
- 표준 기술 스택을 임의로 변경하지 않는다.
- 기존 표준 라이브러리와 컴포넌트를 우선 재사용한다.
- 표준 기술 스택으로 전환하는 데 필요한 의존성 설치 및 제거는 허용한다.
- 그 외 신규 라이브러리 설치 및 버전 변경은 사용자 승인을 받는다.
- shadcn/ui 공식 필수 의존성은 허용한다.
- MUI, Ant Design, Chakra UI, Bootstrap, Redux, Jotai, Recoil, MobX, styled-components 등 표준 기술과 역할이 중복되는 라이브러리의 설치 및 사용을 금지한다.

### 코드 품질 통제
- TypeScript strict 모드를 강제한다.
- 명시적 `any` 및 타입 검사 우회를 금지한다.
- ESLint Error 0, Warning 0을 강제한다.
- `eslint-disable`, `@ts-ignore`, `@ts-nocheck` 사용을 금지한다.
- 미사용 변수 및 import를 제거한다.
- React Hooks 규칙을 엄격하게 준수한다.
- ESLint 검사 대상에서 소스 파일을 임의로 제외하지 않는다.
- 오류 해결을 목적으로 검사 규칙을 완화하거나 비활성화하지 않는다.
- 하네스 및 품질 검증 설정을 사용자 승인 없이 변경하지 않는다.

### Next.js 개발 규칙
- Server Component를 우선 사용한다.
- 필요한 경우에만 Client Component를 사용한다.
- 지역 상태는 React 기본 기능으로 관리한다.
- 클라이언트 전역 상태는 Zustand로 관리한다.
- 모든 업무 데이터 및 인증 요청은 FastAPI를 경유한다.
- Next.js 내부에 FastAPI의 비즈니스 로직을 중복 구현하지 않는다.

### 작업 완료 검증
1. 미승인 의존성 및 금지 라이브러리 검사
2. ESLint Error 0, Warning 0 검사
3. TypeScript 타입 검사
4. Production Build 검사
5. 기존 기능 및 API 연동 회귀 검사

- 모든 검증을 통과해야 작업 완료로 판단한다.
- 검증하지 못한 항목은 사유와 함께 보고한다.
- 설정을 수정하여 코드를 통과시키지 않는다. 코드를 수정하여 설정을 통과시킨다.

