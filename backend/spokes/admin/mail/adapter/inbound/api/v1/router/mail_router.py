from fastapi import APIRouter, HTTPException, Request

from backend.spokes.admin.mail.adapter.inbound.api.v1.schema.mail_schema import MailRequest, MailResult, WebhookResult
from backend.spokes.admin.mail.use_cases.interactors.mail_interactor import MailInteractor

router = APIRouter(prefix="/mail")


@router.post("/send", response_model=MailResult)
def send_mail(request: MailRequest):
    """문의 메일을 발송합니다."""
    try:
        return MailInteractor().send(request)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except RuntimeError as error:
        raise HTTPException(status_code=500, detail=str(error))
    except ConnectionError as error:
        raise HTTPException(status_code=502, detail=str(error))


@router.post("/webhook", response_model=WebhookResult)
async def receive_webhook(request: Request):
    """Resend 발송 이벤트 웹훅을 받습니다."""
    body = await request.body()
    try:
        return MailInteractor().receive_webhook(dict(request.headers), body)
    except PermissionError as error:
        raise HTTPException(status_code=401, detail=str(error))
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except RuntimeError as error:
        raise HTTPException(status_code=500, detail=str(error))
