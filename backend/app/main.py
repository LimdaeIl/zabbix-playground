from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.health import router as health_router
from app.api.snmp import router as snmp_router
from app.api.zabbix import router as zabbix_router

app = FastAPI(
    title="Zabbix Playground API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(zabbix_router)
app.include_router(snmp_router)


@app.get("/")
def root():
    return {"message": "Zabbix Playground API is running"}
