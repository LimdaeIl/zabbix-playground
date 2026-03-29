from fastapi import APIRouter

from app.schemas.snmp import SnmpWalkRequest, SnmpWalkResponse
from app.services.snmp_service import SnmpService

router = APIRouter(prefix="/api/snmp", tags=["snmp"])


@router.post("/walk", response_model=SnmpWalkResponse)
async def snmp_walk(payload: SnmpWalkRequest):
    return await SnmpService.walk(payload)
