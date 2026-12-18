from fastapi import APIRouter, HTTPException

from launcher.mail.model.mail_model import MailRequest, MailResult
from launcher.mail.service.mail_service import MailService

router = APIRouter(prefix="/mail")


@router.post("/send", response_model=MailResult)
def send_mail(request: MailRequest):
    """문의 메일을 발송합니다."""
    try:
        return MailService().send(request)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except RuntimeError as error:
        raise HTTPException(status_code=500, detail=str(error))
    except ConnectionError as error:
        raise HTTPException(status_code=502, detail=str(error))
