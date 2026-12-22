---
name: san_backend
description: Backend commands for managing the backend server.
disable-model-invocation: true
---
```
conda init powershell  
& "$(conda info --base)\shell\condabin\conda-hook.ps1" 
conda activate venv 
conda env list 
python -m pip install -r backend/requirements.txt 
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8080 --reload --reload-dir backend
```
모든 명령은 프로젝트 루트(backend의 상위 폴더)에서 실행한다. import가 `backend.`로 시작하기 때문이다.
## 필수 규칙 (MUST)
명령은 위 순서대로 PowerShell에서 실행한다(MUST). 순서를 바꾸거나 단계를 건너뛰지 않는다.
conda activate venv 후 conda env list에서 venv 옆에 *가 표시되는지 확인한다(MUST). 아니면 설치와 실행을 멈추고 사용자에게 알린다.
pip install이 실패하면 서버를 실행하지 않고 오류 메시지 전문을 보고한다(MUST).
서버는 반드시 127.0.0.1:8080으로만 띄운다(MUST). 0.0.0.0 등 외부 공개 주소로 바꾸지 않는다.
8080 포트가 이미 사용 중이면 기존 프로세스를 임의로 종료하지 말고 사용자에게 확인한다(MUST).
실행 후 http://127.0.0.1:8080/docs 응답을 확인하고 결과를 "되는 것 / 안 되는 것 / 다음 할 일" 3줄로 보고한다(MUST).
requirements.txt나 .env를 임의로 수정하지 않는다(MUST). 수정이 필요하면 이유와 함께 먼저 묻는다.

