from typing import Any

from pydantic import BaseModel


class ZabbixHost(BaseModel):
    hostid: str
    host: str
    name: str | None = None
    status: str | None = None


class ZabbixHostInterface(BaseModel):
    interfaceid: str
    hostid: str
    type: str
    main: str
    useip: str
    ip: str
    dns: str
    port: str


class ZabbixApiError(BaseModel):
    code: int | None = None
    message: str
    data: Any | None = None


class SnmpItemSelection(BaseModel):
    index: str
    if_descr: str | None = None
    if_name: str | None = None
    if_alias: str | None = None


class ZabbixCreateSnmpItemsRequest(BaseModel):
    hostid: str
    interfaceid: str
    selections: list[SnmpItemSelection]


class ZabbixCreatedItem(BaseModel):
    itemid: str
    name: str
    key_: str
    snmp_oid: str


class ZabbixCreateSnmpItemsResponse(BaseModel):
    hostid: str
    interfaceid: str
    created_count: int
    created_items: list[ZabbixCreatedItem]
