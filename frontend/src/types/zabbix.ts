export type ZabbixHost = {
  hostid: string;
  host: string;
  name?: string;
  status?: string;
};

export type ZabbixHostInterface = {
  interfaceid: string;
  hostid: string;
  type: string;
  main: string;
  useip: string;
  ip: string;
  dns: string;
  port: string;
};

export type SnmpInterfaceRow = {
  index: string;
  if_descr?: string | null;
  if_name?: string | null;
  if_alias?: string | null;
  admin_status?: string | null;
  oper_status?: string | null;
  admin_status_raw?: string | null;
  oper_status_raw?: string | null;
};

export type SnmpInterfaceDiscoveryResponse = {
  target_ip: string;
  version: string;
  count: number;
  interfaces: SnmpInterfaceRow[];
};

export type CreateSnmpItemsRequest = {
  hostid: string;
  interfaceid: string;
  selections: Array<{
    index: string;
    if_descr?: string | null;
    if_name?: string | null;
    if_alias?: string | null;
  }>;
};

export type CreatedItem = {
  itemid: string;
  name: string;
  key_: string;
  snmp_oid: string;
};

export type CreateSnmpItemsResponse = {
  hostid: string;
  interfaceid: string;
  created_count: number;
  created_items: CreatedItem[];
};
