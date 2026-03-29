from pydantic import BaseModel, Field


class SnmpWalkRequest(BaseModel):
    target_ip: str = Field(..., description="SNMP target IP address")
    community: str = Field(default="public", description="SNMP community string")
    version: str = Field(default="2c", description="SNMP version: 1, 2c")
    base_oid: str = Field(default="1.3.6.1.2.1.2.2.1", description="Base OID to walk")
    port: int = Field(default=161, description="SNMP UDP port")
    timeout_seconds: int = Field(default=10, ge=1, le=60)


class SnmpWalkLine(BaseModel):
    oid: str
    value: str
    raw: str


class SnmpWalkResponse(BaseModel):
    target_ip: str
    version: str
    base_oid: str
    count: int
    lines: list[SnmpWalkLine]
