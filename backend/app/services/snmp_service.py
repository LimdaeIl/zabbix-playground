from __future__ import annotations

import asyncio
import shlex
from collections import defaultdict

from fastapi import HTTPException

from app.schemas.snmp import (
    SnmpInterfaceDiscoveryRequest,
    SnmpInterfaceDiscoveryResponse,
    SnmpInterfaceRow,
    SnmpWalkLine,
    SnmpWalkRequest,
    SnmpWalkResponse,
)


class SnmpService:
    @staticmethod
    async def _run_snmpwalk(
        *,
        target_ip: str,
        community: str,
        version: str,
        port: int,
        timeout_seconds: int,
        base_oid: str,
    ) -> list[SnmpWalkLine]:
        if version not in {"1", "2c"}:
            raise HTTPException(
                status_code=400,
                detail="Only SNMP versions '1' and '2c' are supported in this step.",
            )

        command = [
            "snmpwalk",
            "-v",
            version,
            "-c",
            community,
            "-On",
            "-t",
            str(timeout_seconds),
            f"{target_ip}:{port}",
            base_oid,
        ]

        try:
            process = await asyncio.create_subprocess_exec(
                *command,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
            )
            stdout, stderr = await process.communicate()
        except FileNotFoundError as exc:
            raise HTTPException(
                status_code=500,
                detail="snmpwalk command is not installed in the backend container.",
            ) from exc
        except Exception as exc:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to execute snmpwalk: {exc}",
            ) from exc

        stdout_text = stdout.decode("utf-8", errors="replace").strip()
        stderr_text = stderr.decode("utf-8", errors="replace").strip()

        if process.returncode != 0:
            raise HTTPException(
                status_code=502,
                detail={
                    "message": "snmpwalk failed",
                    "command": " ".join(shlex.quote(part) for part in command),
                    "stderr": stderr_text,
                },
            )

        lines: list[SnmpWalkLine] = []

        for raw_line in stdout_text.splitlines():
            raw_line = raw_line.strip()
            if not raw_line:
                continue

            if " = " in raw_line:
                oid, value = raw_line.split(" = ", 1)
            else:
                oid, value = raw_line, ""

            lines.append(
                SnmpWalkLine(
                    oid=oid.strip(),
                    value=value.strip(),
                    raw=raw_line,
                )
            )

        return lines

    @staticmethod
    async def walk(payload: SnmpWalkRequest) -> SnmpWalkResponse:
        lines = await SnmpService._run_snmpwalk(
            target_ip=payload.target_ip,
            community=payload.community,
            version=payload.version,
            port=payload.port,
            timeout_seconds=payload.timeout_seconds,
            base_oid=payload.base_oid,
        )

        return SnmpWalkResponse(
            target_ip=payload.target_ip,
            version=payload.version,
            base_oid=payload.base_oid,
            count=len(lines),
            lines=lines,
        )

    @staticmethod
    def _extract_index(oid: str, base_oid: str) -> str | None:
        normalized_oid = oid.lstrip(".")
        normalized_base_oid = base_oid.lstrip(".")

        prefix = f"{normalized_base_oid}."
        if not normalized_oid.startswith(prefix):
            return None

        return normalized_oid[len(prefix) :]

    @staticmethod
    def _clean_snmp_value(value: str) -> str:
        if ": " in value:
            _, cleaned = value.split(": ", 1)
            return cleaned.strip().strip('"')
        return value.strip().strip('"')

    @staticmethod
    def _map_status(value: str) -> str:
        cleaned = SnmpService._clean_snmp_value(value).lower()

        status_map = {
            "1": "up",
            "2": "down",
            "3": "testing",
            "4": "unknown",
            "5": "dormant",
            "6": "notpresent",
            "7": "lowerlayerdown",
            "up(1)": "up",
            "down(2)": "down",
            "testing(3)": "testing",
            "unknown(4)": "unknown",
            "dormant(5)": "dormant",
            "notpresent(6)": "notpresent",
            "lowerlayerdown(7)": "lowerlayerdown",
        }

        return status_map.get(cleaned, cleaned)

    @staticmethod
    async def discover_interfaces(
        payload: SnmpInterfaceDiscoveryRequest,
    ) -> SnmpInterfaceDiscoveryResponse:
        oid_map = {
            "if_descr": "1.3.6.1.2.1.2.2.1.2",
            "admin_status_raw": "1.3.6.1.2.1.2.2.1.7",
            "oper_status_raw": "1.3.6.1.2.1.2.2.1.8",
            "if_name": "1.3.6.1.2.1.31.1.1.1.1",
            "if_alias": "1.3.6.1.2.1.31.1.1.1.18",
        }

        grouped: dict[str, dict[str, str | None]] = defaultdict(dict)

        for field_name, base_oid in oid_map.items():
            try:
                lines = await SnmpService._run_snmpwalk(
                    target_ip=payload.target_ip,
                    community=payload.community,
                    version=payload.version,
                    port=payload.port,
                    timeout_seconds=payload.timeout_seconds,
                    base_oid=base_oid,
                )
            except HTTPException:
                if field_name in {"if_name", "if_alias"}:
                    continue
                raise

            for line in lines:
                index = SnmpService._extract_index(line.oid, base_oid)
                if not index:
                    continue

                grouped[index][field_name] = SnmpService._clean_snmp_value(line.value)

        interfaces: list[SnmpInterfaceRow] = []

        for index in sorted(grouped.keys(), key=lambda x: int(x) if x.isdigit() else x):
            row = grouped[index]

            admin_status_raw = row.get("admin_status_raw")
            oper_status_raw = row.get("oper_status_raw")

            interfaces.append(
                SnmpInterfaceRow(
                    index=index,
                    if_descr=row.get("if_descr"),
                    if_name=row.get("if_name"),
                    if_alias=row.get("if_alias"),
                    admin_status=SnmpService._map_status(admin_status_raw or ""),
                    oper_status=SnmpService._map_status(oper_status_raw or ""),
                    admin_status_raw=admin_status_raw,
                    oper_status_raw=oper_status_raw,
                )
            )

        for line in lines:
            index = SnmpService._extract_index(line.oid, base_oid)
            print("DEBUG", field_name, line.oid, "=>", index)
            if not index:
                continue
        return SnmpInterfaceDiscoveryResponse(
            target_ip=payload.target_ip,
            version=payload.version,
            count=len(interfaces),
            interfaces=interfaces,
        )
