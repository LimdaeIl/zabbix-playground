from fastapi import APIRouter

from app.schemas.snmp import (
    SnmpInterfaceDiscoveryRequest,
    SnmpInterfaceDiscoveryResponse,
    SnmpWalkRequest,
    SnmpWalkResponse,
)
from app.services.snmp_service import SnmpService

router = APIRouter(prefix="/api/snmp", tags=["snmp"])


@router.post("/walk", response_model=SnmpWalkResponse)
async def snmp_walk(payload: SnmpWalkRequest):
    return await SnmpService.walk(payload)


@router.post("/interfaces", response_model=SnmpInterfaceDiscoveryResponse)
async def snmp_discover_interfaces(payload: SnmpInterfaceDiscoveryRequest):
    return await SnmpService.discover_interfaces(payload)
