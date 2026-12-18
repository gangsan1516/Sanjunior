from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


app = FastAPI()

FRONTEND_ORIGIN = "https://sanjunior.com""http://127.0.0.1:5173","http://localhost:5173","http://127.0.0.1:3000", "http://localhost:3000","https://www.sanjunior.com"
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

