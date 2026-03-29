from fastapi import APIRouter

from app.schemas.zabbix import (
    ZabbixCreateSnmpItemsRequest,
    ZabbixCreateSnmpItemsResponse,
    ZabbixHost,
    ZabbixHostInterface,
)
from app.services.zabbix_api import ZabbixAPIClient

router = APIRouter(prefix="/api/zabbix", tags=["zabbix"])


@router.get("/login-test")
async def login_test():
    client = ZabbixAPIClient()
    token = await client.login()
    return {
        "message": "Zabbix login successful",
        "token_preview": f"{token[:8]}..." if token else None,
    }


@router.get("/hosts", response_model=list[ZabbixHost])
async def get_hosts():
    client = ZabbixAPIClient()
    hosts = await client.host_get()
    return hosts


@router.get("/host-interfaces/{hostid}", response_model=list[ZabbixHostInterface])
async def get_host_interfaces(hostid: str):
    client = ZabbixAPIClient()
    interfaces = await client.hostinterface_get(hostid=hostid)
    return interfaces


@router.post("/items/create-snmp", response_model=ZabbixCreateSnmpItemsResponse)
async def create_snmp_items(payload: ZabbixCreateSnmpItemsRequest):
    client = ZabbixAPIClient()
    return await client.create_snmp_items(
        hostid=payload.hostid,
        interfaceid=payload.interfaceid,
        selections=payload.selections,
    )
