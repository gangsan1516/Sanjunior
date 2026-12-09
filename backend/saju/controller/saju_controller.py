from fastapi import APIRouter

from saju.model.saju_model import SajuRequest
from saju.service.saju_service import SajuService

router = APIRouter()

@router.post("/saju")
async def read_saju(request: SajuRequest):
    return SajuService().read_saju(request)
