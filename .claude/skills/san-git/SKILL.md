---
name: san-git
description: Git commands for managing code repositories.
disable-model-invocation:   true

---

```
git add .
git commit -m "$message"
git push
```

## 필수 규칙(MUST)
- $message는 사용자가 입력하지 않는다. 클로드가 매번 실행 직전에 git status와 git diff --staged로 실제 변경 내용을 확인한 뒤 맥락에 맞게 자동 생성해야 한다(MUST).
커밋마다 변경 내용에 따라 메시지가 달라져야 한다(MUST). 고정 문구나 이전 메시지 재사용은 금지한다.
형식: <type>: <한 줄 요약> (type은 feat, fix, docs, refactor, test, chore 중 하나), 요약은 50자 이내, 필요하면 빈 줄 뒤에 변경 이유를 본문으로 적는다.
변경 사항이 없으면 커밋과 푸시를 하지 않고 그 사실을 알린다.
.env 등 비밀정보 파일이 스테이징되면 커밋 전에 멈추고 사용자에게 확인한다.
