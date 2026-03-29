from __future__ import annotations

from typing import Any

import httpx
from fastapi import HTTPException

from app.core.config import settings


class ZabbixAPIClient:
    def __init__(self) -> None:
        self.url = settings.zabbix_url
        self.username = settings.zabbix_user
        self.password = settings.zabbix_password

    async def _post(self, payload: dict[str, Any]) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(self.url, json=payload)
            response.raise_for_status()
            data = response.json()

        if "error" in data:
            error = data["error"]
            raise HTTPException(
                status_code=502,
                detail={
                    "message": "Zabbix API error",
                    "zabbix_error": error,
                },
            )

        return data

    async def login(self) -> str:
        payload = {
            "jsonrpc": "2.0",
            "method": "user.login",
            "params": {
                "username": self.username,
                "password": self.password,
            },
            "id": 1,
        }

        data = await self._post(payload)
        token = data.get("result")

        if not token:
            raise HTTPException(
                status_code=502, detail="Failed to get Zabbix auth token"
            )

        return token

    async def host_get(self) -> list[dict[str, Any]]:
        token = await self.login()

        payload = {
            "jsonrpc": "2.0",
            "method": "host.get",
            "params": {
                "output": ["hostid", "host", "name", "status"],
                "sortfield": "name",
            },
            "auth": token,
            "id": 2,
        }

        data = await self._post(payload)
        return data.get("result", [])

    async def hostinterface_get(self, hostid: str) -> list[dict[str, Any]]:
        token = await self.login()

        payload = {
            "jsonrpc": "2.0",
            "method": "hostinterface.get",
            "params": {
                "output": [
                    "interfaceid",
                    "hostid",
                    "type",
                    "main",
                    "useip",
                    "ip",
                    "dns",
                    "port",
                ],
                "hostids": [hostid],
            },
            "auth": token,
            "id": 3,
        }

        data = await self._post(payload)
        return data.get("result", [])
