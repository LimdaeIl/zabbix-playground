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
