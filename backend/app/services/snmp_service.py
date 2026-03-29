from __future__ import annotations

import asyncio
import shlex

from fastapi import HTTPException

from app.schemas.snmp import SnmpWalkLine, SnmpWalkRequest, SnmpWalkResponse


class SnmpService:
    @staticmethod
    async def walk(payload: SnmpWalkRequest) -> SnmpWalkResponse:
        if payload.version not in {"1", "2c"}:
            raise HTTPException(
                status_code=400,
                detail="Only SNMP versions '1' and '2c' are supported in this step.",
            )

        command = [
            "snmpwalk",
            "-v",
            payload.version,
            "-c",
            payload.community,
            "-On",
            "-t",
            str(payload.timeout_seconds),
            f"{payload.target_ip}:{payload.port}",
            payload.base_oid,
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

        return SnmpWalkResponse(
            target_ip=payload.target_ip,
            version=payload.version,
            base_oid=payload.base_oid,
            count=len(lines),
            lines=lines,
        )
