---
name: junior_frontend
description: Frontend commands for managing the frontend server.
disable-model-invocation:   true

---
```
cd frontend 
npm ci 
npm run dev
```

## 필수 규칙 (MUST)
명령은 위 순서대로 실행한다(MUST). 단계를 건너뛰지 않는다.
npm ci는 package-lock.json이 있을 때만 실행한다(MUST). 없으면 멈추고 사용자에게 알린다. npm install로 임의 대체하지 않는다.
npm ci가 실패하면 개발 서버를 실행하지 않고 오류 메시지 전문을 보고한다(MUST).
package.json, package-lock.json, .env* 파일을 임의로 수정하지 않는다(MUST). 수정이 필요하면 이유와 함께 먼저 묻는다.
개발 서버 포트(기본 3000)가 이미 사용 중이면 기존 프로세스를 임의로 종료하지 말고 사용자에게 확인한다(MUST).
실행 후 http://localhost:3000 응답을 확인하고 결과를 "되는 것 / 안 되는 것 / 다음 할 일" 3줄로 보고한다(MUST).
