# 메인 파이썬
import os
from pathlib import Path
import re
import resend

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.shared.auth.controller.auth_controller import router as auth_router
from backend.spokes.workspace.seoul.adapter.controller.cctv_controller import router as cctv_router
from backend.spokes.workspace.seoul.adapter.controller.crime_controller import router as crime_router
from backend.spokes.workspace.seoul.adapter.controller.correlation_controller import router as correlation_router
from backend.spokes.workspace.seoul.adapter.controller.map_controller import router as map_router
from backend.spokes.workspace.seoul.adapter.controller.population_controller import router as population_router
from backend.spokes.workspace.seoul.adapter.controller.seoul_controller import router as seoul_router
from backend.spokes.launcher.feature.controller.feature_controller import router as feature_router
from backend.shared.login.controller.google_login_controller import router as google_login_router
from backend.spokes.admin.dev_report.adapter.inbound.api.v1.router.dev_report_router import router as dev_report_router
from backend.spokes.admin.mail.adapter.inbound.api.v1.router.mail_admin_router import router as mail_admin_router
from backend.spokes.admin.mail.adapter.inbound.api.v1.router.mail_router import router as mail_router
from backend.spokes.workspace.team.adapter.inbound.api.v1.router.team_mail_router import router as team_mail_router
from backend.spokes.workspace.team.adapter.inbound.api.v1.router.team_router import router as team_router
from backend.spokes.workspace.titanic.adapter.inbound.api.v1.router.titanic_router import router as titanic_router


def _load_env_files() -> None:
    """backend/.env(및 fallback 경로)의 환경변수를 로드합니다."""
    base_dir = Path(__file__).resolve().parent
    for env_path in (base_dir / ".env", base_dir / "__pycache__" / ".env"):
        if not env_path.is_file():
            continue
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value


_load_env_files()


def _cors_settings() -> tuple[list[str], str | None]:
    """허용할 CORS origin 목록과 정규식을 반환합니다."""
    origins = [
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://localhost:3000",
        "https://www.sanjunior.com", "https://sanjunior.com",]
    
    raw_origins = os.getenv("CORS_ORIGINS", "")
    extra_origins = [
        item.strip().rstrip("/") for item in raw_origins.split(",") if item.strip()
    ]
    for origin in extra_origins:
        if origin not in origins:
            origins.append(origin)

    origin_regex = os.getenv("CORS_ORIGIN_REGEX", "").strip()
    if not origin_regex and not extra_origins:
        origin_regex = r"https://[a-zA-Z0-9-]+\.vercel\.app"

    return origins, origin_regex or None


_cors_origins, _cors_origin_regex = _cors_settings()

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_origin_regex=_cors_origin_regex,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)
app.include_router(auth_router)
app.include_router(titanic_router)
app.include_router(feature_router)
app.include_router(cctv_router)
app.include_router(crime_router)
app.include_router(population_router)
app.include_router(map_router)
app.include_router(correlation_router)
app.include_router(seoul_router)
app.include_router(google_login_router)
app.include_router(mail_router)
app.include_router(mail_admin_router)
app.include_router(dev_report_router)
app.include_router(team_router)
app.include_router(team_mail_router)


@app.get("/")
def health():
    return {"status": "ok"}

CAPITALS = {
    "한국": "서울",
    "대한민국": "서울",
    "미국": "워싱턴 D.C.",
    "일본": "도쿄",
    "중국": "베이징",
}

PLANETS = {
"수성": "1번째",
"금성": "2번째",
"지구": "3번째",
"화성": "4번째",
"목성": "5번째",
"토성": "6번째",
"천왕성": "7번째",
"해왕성": "8번째",
}

CURRENCIES = {
    "한국": "원",
    "미국": "달러",
    "일본": "엔",
    "중국": "위안",
    "영국": "파운드",
}
# '한국 수도는 어디야?'와 같은 짧은 질문 형식만 받습니다.
CAPITAL_QUESTION = re.compile(
    r"(대한민국|한국|미국|일본|중국)(?:\s*의)?\s*수도"
    r"(?:\s*[는가])?\s*(?:어디(?:야|예요|인가요|입니까|인지\s*알려\s*줘)?|"
    r"뭐(?:야|예요|죠)?|알려\s*줘)?\s*[?!.]*"
)

# '수성은 어디야?'와 같은 짧은 질문 형식만 받습니다.
PLANET_QUESTION = re.compile(
r"(수성|금성|지구|화성|목성|토성|천왕성|해왕성)(?:\s*은|는)?\s*(?:어디(?:야|예요|인가요|입니까|인지\s*알려\s*줘)?|"
r"뭐(?:야|예요|죠)?|알려\s*줘)?\s*[?!.]*"
)

# '한국 화폐 단위는 뭐야?'와 같은 짧은 질문 형식만 받습니다.
CURRENCY_QUESTION = re.compile(
    r"(한국|미국|일본|중국|영국)(?:\s*의)?\s*(?:화폐\s*단위|화폐|통화)"
    r"(?:\s*[는가])?\s*"
    r"(?:뭐(?:야|예요|죠)?|무엇(?:이야|인가요|입니까)?|알려\s*줘)?\s*[?!.]*"
)

class Question(BaseModel):
    question: str


@app.post("/chat")
def chat(data: Question):
    question = data.question.strip()
    for pattern, answers in (
        (CAPITAL_QUESTION, CAPITALS),
        (PLANET_QUESTION, PLANETS),
        (CURRENCY_QUESTION, CURRENCIES),
    ):
        match = pattern.fullmatch(question)
        if match:
            key = match.group(1)
            return {"answer": f"{answers[key]}입니다."}

    return {"answer": "해당 정보가 없습니다."}

resend.api_key = os.getenv("RESEND_API_KEY")

@app.post("/send-email")    

def send_email (to: str, subject: str, html: str):
    try:
        email = resend.Email(
            from_email="noreply@yourapp.com",
            to=to,
            subject=subject,
            html=html
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail="이메일 전송에 실패했습니다.")