from __future__ import annotations

from typing import Any

import httpx
from fastapi import HTTPException

from app.core.config import settings
from app.schemas.zabbix import (
    SnmpItemSelection,
    ZabbixCreatedItem,
    ZabbixCreateSnmpItemsResponse,
)

ZABBIX_ITEM_TYPE_SNMP_AGENT = 20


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
            print("ZABBIX API ERROR:", error)
            print("ZABBIX API PAYLOAD:", payload)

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
                status_code=502,
                detail="Failed to get Zabbix auth token",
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

    async def item_get_by_key(
        self,
        token: str,
        hostid: str,
        key_: str,
    ) -> list[dict[str, Any]]:
        payload = {
            "jsonrpc": "2.0",
            "method": "item.get",
            "params": {
                "output": ["itemid", "name", "key_"],
                "hostids": [hostid],
                "filter": {
                    "key_": [key_],
                },
            },
            "auth": token,
            "id": 50,
        }

        data = await self._post(payload)
        return data.get("result", [])

    async def create_snmp_items(
        self,
        *,
        hostid: str,
        interfaceid: str,
        selections: list[SnmpItemSelection],
    ) -> ZabbixCreateSnmpItemsResponse:
        token = await self.login()

        interfaces = await self.hostinterface_get(hostid)

        matched = next(
            (item for item in interfaces if item["interfaceid"] == interfaceid),
            None,
        )

        if not matched:
            raise HTTPException(
                status_code=400,
                detail={
                    "message": "The given interfaceid does not belong to the selected host.",
                    "hostid": hostid,
                    "interfaceid": interfaceid,
                    "available_interfaces": interfaces,
                },
            )

        if matched["type"] != "2":
            raise HTTPException(
                status_code=400,
                detail={
                    "message": "Selected interfaceid is not an SNMP interface. A type=2 interface is required.",
                    "hostid": hostid,
                    "interfaceid": interfaceid,
                    "selected_interface": matched,
                    "available_interfaces": interfaces,
                },
            )

        if not selections:
            raise HTTPException(
                status_code=400,
                detail="At least one SNMP interface selection is required.",
            )

        item_definitions: list[dict[str, str | int]] = []
        created_items: list[ZabbixCreatedItem] = []

        for selection in selections:
            label = (
                selection.if_name or selection.if_descr or f"ifIndex-{selection.index}"
            )

            metrics = [
                {
                    "name": f"Interface {label} Oper Status",
                    "key_": f"custom.ifOperStatus[{selection.index}]",
                    "snmp_oid": f"1.3.6.1.2.1.2.2.1.8.{selection.index}",
                    "value_type": 3,
                    "units": "",
                    "delay": "30s",
                },
                {
                    "name": f"Interface {label} In Octets",
                    "key_": f"custom.ifInOctets[{selection.index}]",
                    "snmp_oid": f"1.3.6.1.2.1.2.2.1.10.{selection.index}",
                    "value_type": 3,
                    "units": "",
                    "delay": "30s",
                },
                {
                    "name": f"Interface {label} Out Octets",
                    "key_": f"custom.ifOutOctets[{selection.index}]",
                    "snmp_oid": f"1.3.6.1.2.1.2.2.1.16.{selection.index}",
                    "value_type": 3,
                    "units": "",
                    "delay": "30s",
                },
            ]

            item_definitions.extend(metrics)

        for idx, item in enumerate(item_definitions, start=100):
            existing = await self.item_get_by_key(
                token=token,
                hostid=hostid,
                key_=str(item["key_"]),
            )

            if existing:
                print(
                    "SKIP EXISTING ITEM:",
                    {
                        "hostid": hostid,
                        "key_": item["key_"],
                        "existing": existing,
                    },
                )
                continue

            payload = {
                "jsonrpc": "2.0",
                "method": "item.create",
                "params": {
                    "name": item["name"],
                    "key_": item["key_"],
                    "hostid": hostid,
                    "type": ZABBIX_ITEM_TYPE_SNMP_AGENT,
                    "value_type": item["value_type"],
                    "interfaceid": interfaceid,
                    "snmp_oid": item["snmp_oid"],
                    "delay": item["delay"],
                    "units": item["units"],
                },
                "auth": token,
                "id": idx,
            }

            data = await self._post(payload)
            itemids = data.get("result", {}).get("itemids", [])

            if itemids:
                created_items.append(
                    ZabbixCreatedItem(
                        itemid=itemids[0],
                        name=str(item["name"]),
                        key_=str(item["key_"]),
                        snmp_oid=str(item["snmp_oid"]),
                    )
                )

        return ZabbixCreateSnmpItemsResponse(
            hostid=hostid,
            interfaceid=interfaceid,
            created_count=len(created_items),
            created_items=created_items,
        )
