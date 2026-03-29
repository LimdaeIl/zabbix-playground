import type {
  CreateSnmpItemsRequest,
  CreateSnmpItemsResponse,
  SnmpInterfaceDiscoveryResponse,
  ZabbixHost,
  ZabbixHostInterface,
} from "../types/zabbix";

const API_BASE_URL = "http://localhost:8000";

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`API request failed: ${response.status} ${text}`);
  }

  return response.json() as Promise<T>;
}

export async function fetchHosts(): Promise<ZabbixHost[]> {
  const response = await fetch(`${API_BASE_URL}/api/zabbix/hosts`);
  return handleResponse<ZabbixHost[]>(response);
}

export async function fetchHostInterfaces(hostid: string): Promise<ZabbixHostInterface[]> {
  const response = await fetch(`${API_BASE_URL}/api/zabbix/host-interfaces/${hostid}`);
  return handleResponse<ZabbixHostInterface[]>(response);
}

export async function discoverSnmpInterfaces(params: {
  target_ip: string;
  community: string;
  version: string;
  port: number;
  timeout_seconds: number;
}): Promise<SnmpInterfaceDiscoveryResponse> {
  const response = await fetch(`${API_BASE_URL}/api/snmp/interfaces`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(params),
  });

  return handleResponse<SnmpInterfaceDiscoveryResponse>(response);
}

export async function createSnmpItems(payload: CreateSnmpItemsRequest): Promise<CreateSnmpItemsResponse> {
  const response = await fetch(`${API_BASE_URL}/api/zabbix/items/create-snmp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return handleResponse<CreateSnmpItemsResponse>(response);
}
