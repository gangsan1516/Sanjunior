# 메인 파이썬
from datetime import datetime
import json
import os
from pathlib import Path
import re
import urllib.error
import urllib.request
import resend

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from seoul.controller.cctv_controller import router as cctv_router
from seoul.controller.crime_controller import router as crime_router
from seoul.controller.correlation_controller import router as correlation_router
from seoul.controller.map_controller import router as map_router
from seoul.controller.population_controller import router as population_router
from seoul.controller.seoul_controller import router as seoul_router
from launcher.feature.controller.feature_controller import router as feature_router
from launcher.login.controller.google_login_controller import router as google_login_router
from launcher.login.service.admin_service import is_admin
from launcher.mail.controller.mail_admin_controller import router as mail_admin_router
from launcher.mail.controller.mail_controller import router as mail_router
from titanic.controller.titanic_controller import router as titanic_router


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


def _supabase_config() -> tuple[str, str]:
    supabase_url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
    supabase_key = (
        os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_ANON_KEY") or ""
    ).strip()
    if not supabase_url.startswith(("http://", "https://")) or not supabase_key:
        raise HTTPException(
            status_code=500,
            detail="백엔드에 Supabase 설정(SUPABASE_URL, SUPABASE_KEY)이 없습니다.",
        )
    return supabase_url, supabase_key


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


class LoginRequest(BaseModel):
    email: str
    password: str


@app.post("/login")
def login(data: LoginRequest):
    email = data.email.strip()
    password = data.password
    if not email or not password:
        raise HTTPException(status_code=400, detail="이메일과 비밀번호를 입력해 주세요.")


    #프론트에서 넘어온 이메일 과 진입시간을 작성하는 로그
    entered_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[LOGIN] email={email}, entered_at={entered_at}", flush=True)

    supabase_url, supabase_key = _supabase_config()

    token_url = f"{supabase_url}/auth/v1/token?grant_type=password"
    payload = json.dumps({"email": email, "password": password}).encode("utf-8")
    request = urllib.request.Request(
        token_url,
        data=payload,
        headers={
            "apikey": supabase_key,
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            result = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        error_detail = "아이디(이메일) 또는 비밀번호가 올바르지 않습니다."
        try:
            err_body = json.loads(exc.read().decode("utf-8"))
            msg = err_body.get("error_description") or err_body.get("msg") or ""
            if "Email not confirmed" in msg:
                error_detail = "이메일 인증이 완료되지 않았습니다."
            elif exc.code >= 500:
                error_detail = "Supabase 인증 서버 오류가 발생했습니다."
        except Exception:
            pass
        raise HTTPException(status_code=401, detail=error_detail)
    except urllib.error.URLError:
        raise HTTPException(
            status_code=502, detail="Supabase 서버에 연결할 수 없습니다."
        )

    access_token = result.get("access_token")
    user = result.get("user")
    if not access_token or not user:
        raise HTTPException(
            status_code=401, detail="Supabase 로그인 승인을 받지 못했습니다."
        )

    return {
        "approved": True,
        "access_token": access_token,
        "user": {
            "id": user.get("id"),
            "email": user.get("email"),
            "is_admin": is_admin(user.get("email")),
        },
    }


@app.post("/session")
def verify_session(authorization: str | None = Header(default=None)):
    scheme, _, access_token = (authorization or "").partition(" ")
    if scheme.lower() != "bearer" or not access_token.strip():
        raise HTTPException(status_code=401, detail="로그인 상태가 유효하지 않습니다.")

    supabase_url, supabase_key = _supabase_config()
    request = urllib.request.Request(
        f"{supabase_url}/auth/v1/user",
        headers={
            "apikey": supabase_key,
            "Authorization": f"Bearer {access_token.strip()}",
        },
        method="GET",
    )

    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            user = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        if exc.code >= 500:
            raise HTTPException(
                status_code=502, detail="Supabase 인증 서버 오류가 발생했습니다."
            )
        raise HTTPException(status_code=401, detail="로그인 상태가 만료되었습니다.")
    except urllib.error.URLError:
        raise HTTPException(
            status_code=502, detail="Supabase 서버에 연결할 수 없습니다."
        )

    if not isinstance(user, dict) or not user.get("id"):
        raise HTTPException(status_code=401, detail="로그인 상태가 유효하지 않습니다.")

    return {
        "approved": True,
        "user": {
            "id": user.get("id"),
            "email": user.get("email"),
            "is_admin": is_admin(user.get("email")),
        },
    }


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
