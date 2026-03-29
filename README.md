## Zabbix Playground

Zabbix API + SNMP + React UI를 이용한 모니터링 자동화 실습 프로젝트

### 프로젝트 목적

이 프로젝트는 다음을 목표로 한다:

### Zabbix API 구조 이해

SNMP 기반 인터페이스 탐색
사용자 선택 기반 Item 자동 생성
그룹웨어 연동 가능한 구조 설계

### 전체 아키텍처

```
[Frontend (React/Vite)]
↓
[Backend (FastAPI)]
↓
[Zabbix API]
↓
[Zabbix Server + Agent + MySQL]
↓
[SNMP 대상 (snmp-sim)]
```

### 구성 요소

**1. Zabbix (Docker)**

- Zabbix Server
- Zabbix Web
- Zabbix Agent
- MySQL

**2. Backend (FastAPI)**

- Zabbix API wrapper
- SNMP walk 기능
- Item 생성 로직

**3. Frontend (React + Vite)**

- Host 선택
- Interface 조회
- SNMP 탐색
- Item 생성

**4. SNMP Simulator**

- 테스트용 SNMP 장비
- snmp-sim 컨테이너

### 실행 방법

```
docker compose up -d --build
```

**접속 방법**

- Zabbix UI: http://localhost:8080
- Backend Swagger: http://localhost:8000/docs
- Frontend: http://localhost:5173

### 주요 기능 흐름

1. Zabbix Host 조회

```json
GET /api/zabbix/hosts
```

2. Host Interface 조회

```json
GET /api/zabbix/host-interfaces/{hostid}
```

- type=2 → SNMP 인터페이스

3. SNMP 인터페이스 탐색

```json
POST /api/snmp/interfaces
```

예시 요청

```json
{
  "target_ip": "snmp-sim",
  "community": "public",
  "version": "2c",
  "port": 161,
  "timeout_seconds": 10
}
```

→ 결과: 인터페이스 목록 (lo, eth0 등)

### 4. SNMP Item 생성

```json
{
  "hostid": "10680",
  "interfaceid": "31",
  "selections": [
    {
      "index": "1",
      "if_name": "lo"
    }
  ]
}
```

### 생성되는 Item 구조

각 인터페이스마다 3개 생성

1. ifOperStatus → 상태
2. ifInOctets → 수신 트래픽
3. ifOutOctets → 송신 트래픽

**OID**

- 1.3.6.1.2.1.2.2.1.8.X
- 1.3.6.1.2.1.2.2.1.10.X
- 1.3.6.1.2.1.2.2.1.16.X
