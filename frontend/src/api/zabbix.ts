import type { ZabbixHost, ZabbixHostInterface } from "../types/zabbix";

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
