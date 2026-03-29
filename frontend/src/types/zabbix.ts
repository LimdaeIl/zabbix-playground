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
