import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import './App.css'
import {
  createSnmpItems,
  discoverSnmpInterfaces,
  fetchHostInterfaces,
  fetchHosts,
} from './api/zabbix'
import type {
  CreatedItem,
  SnmpInterfaceRow,
  ZabbixHost,
  ZabbixHostInterface,
} from './types/zabbix'

function interfaceTypeLabel(type: string): string {
  switch (type) {
    case '1':
      return 'Agent'
    case '2':
      return 'SNMP'
    case '3':
      return 'IPMI'
    case '4':
      return 'JMX'
    default:
      return `Unknown (${type})`
  }
}

function mainLabel(main: string): string {
  return main === '1' ? 'Yes' : 'No'
}

function useIpLabel(useip: string): string {
  return useip === '1' ? 'IP' : 'DNS'
}

function App() {
  const [hosts, setHosts] = useState<ZabbixHost[]>([])
  const [selectedHostId, setSelectedHostId] = useState<string>('')
  const [interfaces, setInterfaces] = useState<ZabbixHostInterface[]>([])

  const [hostsLoading, setHostsLoading] = useState<boolean>(false)
  const [interfacesLoading, setInterfacesLoading] = useState<boolean>(false)

  const [hostsError, setHostsError] = useState<string>('')
  const [interfacesError, setInterfacesError] = useState<string>('')

  const [snmpTargetIp, setSnmpTargetIp] = useState<string>('snmp-sim')
  const [snmpCommunity, setSnmpCommunity] = useState<string>('public')
  const [snmpVersion, setSnmpVersion] = useState<string>('2c')
  const [snmpPort, setSnmpPort] = useState<number>(161)
  const [snmpTimeout, setSnmpTimeout] = useState<number>(10)

  const [snmpLoading, setSnmpLoading] = useState<boolean>(false)
  const [snmpError, setSnmpError] = useState<string>('')
  const [snmpInterfaces, setSnmpInterfaces] = useState<SnmpInterfaceRow[]>([])

  const [selectedSnmpIndexes, setSelectedSnmpIndexes] = useState<string[]>([])

  const [createItemsLoading, setCreateItemsLoading] = useState<boolean>(false)
  const [createItemsError, setCreateItemsError] = useState<string>('')
  const [createdItems, setCreatedItems] = useState<CreatedItem[]>([])

  useEffect(() => {
    const loadHosts = async () => {
      try {
        setHostsLoading(true)
        setHostsError('')

        const data = await fetchHosts()
        setHosts(data)

        if (data.length > 0) {
          const preferred = data.find((host) => host.host === 'snmp-sim-host') ?? data[0]
          setSelectedHostId(preferred.hostid)
        }
      } catch (error) {
        console.error(error)
        setHostsError('호스트 목록을 불러오지 못했습니다.')
      } finally {
        setHostsLoading(false)
      }
    }

    loadHosts()
  }, [])

  useEffect(() => {
    const loadInterfaces = async () => {
      if (!selectedHostId) {
        setInterfaces([])
        return
      }

      try {
        setInterfacesLoading(true)
        setInterfacesError('')

        const data = await fetchHostInterfaces(selectedHostId)
        setInterfaces(data)
      } catch (error) {
        console.error(error)
        setInterfacesError('인터페이스 목록을 불러오지 못했습니다.')
      } finally {
        setInterfacesLoading(false)
      }
    }

    loadInterfaces()
  }, [selectedHostId])

  const selectedHost = useMemo(
    () => hosts.find((host) => host.hostid === selectedHostId),
    [hosts, selectedHostId],
  )

  const snmpZabbixInterfaces = useMemo(
    () => interfaces.filter((item) => item.type === '2'),
    [interfaces],
  )

  const selectedZabbixSnmpInterface = useMemo(
    () => snmpZabbixInterfaces[0] ?? null,
    [snmpZabbixInterfaces],
  )

  const toggleSnmpSelection = (index: string) => {
    setSelectedSnmpIndexes((prev) =>
      prev.includes(index) ? prev.filter((item) => item !== index) : [...prev, index],
    )
  }

  const toggleAllSnmpSelections = () => {
    if (selectedSnmpIndexes.length === snmpInterfaces.length) {
      setSelectedSnmpIndexes([])
      return
    }

    setSelectedSnmpIndexes(snmpInterfaces.map((item) => item.index))
  }

  const handleDiscoverSnmpInterfaces = async () => {
    try {
      setSnmpLoading(true)
      setSnmpError('')
      setCreateItemsError('')
      setCreatedItems([])

      const response = await discoverSnmpInterfaces({
        target_ip: snmpTargetIp,
        community: snmpCommunity,
        version: snmpVersion,
        port: snmpPort,
        timeout_seconds: snmpTimeout,
      })

      setSnmpInterfaces(response.interfaces)
      setSelectedSnmpIndexes([])
    } catch (error) {
      console.error(error)
      setSnmpError('SNMP 인터페이스 탐색에 실패했습니다.')
      setSnmpInterfaces([])
      setSelectedSnmpIndexes([])
    } finally {
      setSnmpLoading(false)
    }
  }

  const handleCreateSnmpItems = async () => {
    if (!selectedHostId) {
      setCreateItemsError('먼저 Zabbix 호스트를 선택하세요.')
      return
    }

    if (!selectedZabbixSnmpInterface) {
      setCreateItemsError('선택한 호스트에는 SNMP 인터페이스(type=2)가 없습니다.')
      return
    }

    const selections = snmpInterfaces.filter((item) => selectedSnmpIndexes.includes(item.index))

    if (selections.length === 0) {
      setCreateItemsError('생성할 SNMP 인터페이스를 먼저 선택하세요.')
      return
    }

    try {
      setCreateItemsLoading(true)
      setCreateItemsError('')
      setCreatedItems([])

      const response = await createSnmpItems({
        hostid: selectedHostId,
        interfaceid: selectedZabbixSnmpInterface.interfaceid,
        selections: selections.map((item) => ({
          index: item.index,
          if_descr: item.if_descr,
          if_name: item.if_name,
          if_alias: item.if_alias,
        })),
      })

      setCreatedItems(response.created_items)
    } catch (error) {
      console.error(error)
      setCreateItemsError('Zabbix SNMP item 생성에 실패했습니다.')
      setCreatedItems([])
    } finally {
      setCreateItemsLoading(false)
    }
  }

  return (
    <div style={pageStyle}>
      <header style={headerStyle}>
        <h1 style={{ margin: 0 }}>Zabbix Playground</h1>
        <p style={{ marginTop: '0.5rem', color: '#555' }}>
          Zabbix host/interface 조회, SNMP 인터페이스 탐색, SNMP item 생성을 한 화면에서 확인합니다.
        </p>
      </header>

      <section style={sectionStyle}>
        <h2 style={sectionTitleStyle}>1. Zabbix 호스트 선택</h2>

        {hostsLoading && <p>호스트 목록 불러오는 중...</p>}
        {hostsError && <p style={errorTextStyle}>{hostsError}</p>}

        {!hostsLoading && !hostsError && (
          <>
            <div style={rowStyle}>
              <div style={fieldBlockStyle}>
                <label htmlFor="host-select">Host</label>
                <select
                  id="host-select"
                  value={selectedHostId}
                  onChange={(e) => setSelectedHostId(e.target.value)}
                  style={inputStyle}
                >
                  {hosts.map((host) => (
                    <option key={host.hostid} value={host.hostid}>
                      {host.name || host.host} (hostid: {host.hostid})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={infoBoxStyle}>
              <div>
                <strong>선택된 호스트:</strong>{' '}
                {selectedHost ? `${selectedHost.name || selectedHost.host}` : '-'}
              </div>
              <div>
                <strong>hostid:</strong> {selectedHostId || '-'}
              </div>
            </div>
          </>
        )}
      </section>

      <section style={sectionStyle}>
        <h2 style={sectionTitleStyle}>2. Zabbix 인터페이스 확인</h2>

        {interfacesLoading && <p>인터페이스 목록 불러오는 중...</p>}
        {interfacesError && <p style={errorTextStyle}>{interfacesError}</p>}

        {!interfacesLoading && !interfacesError && interfaces.length === 0 && (
          <p>표시할 인터페이스가 없습니다.</p>
        )}

        {!interfacesLoading && !interfacesError && interfaces.length > 0 && (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={thStyle}>Interface ID</th>
                    <th style={thStyle}>Type</th>
                    <th style={thStyle}>Main</th>
                    <th style={thStyle}>Connect By</th>
                    <th style={thStyle}>IP</th>
                    <th style={thStyle}>DNS</th>
                    <th style={thStyle}>Port</th>
                  </tr>
                </thead>
                <tbody>
                  {interfaces.map((item) => (
                    <tr key={item.interfaceid}>
                      <td style={tdStyle}>{item.interfaceid}</td>
                      <td style={tdStyle}>{interfaceTypeLabel(item.type)}</td>
                      <td style={tdStyle}>{mainLabel(item.main)}</td>
                      <td style={tdStyle}>{useIpLabel(item.useip)}</td>
                      <td style={tdStyle}>{item.ip || '-'}</td>
                      <td style={tdStyle}>{item.dns || '-'}</td>
                      <td style={tdStyle}>{item.port}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: '1rem' }}>
              {selectedZabbixSnmpInterface ? (
                <div style={successBoxStyle}>
                  <strong>SNMP 인터페이스 확인됨:</strong>{' '}
                  interfaceid={selectedZabbixSnmpInterface.interfaceid}, port=
                  {selectedZabbixSnmpInterface.port}
                </div>
              ) : (
                <div style={warningBoxStyle}>
                  선택한 호스트에는 SNMP 인터페이스(type=2)가 없습니다. 이 상태에서는 SNMP item 생성이
                  불가능합니다.
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <section style={sectionStyle}>
        <h2 style={sectionTitleStyle}>3. SNMP 인터페이스 탐색</h2>

        <div style={gridStyle}>
          <div style={fieldBlockStyle}>
            <label>Target IP / Host</label>
            <input
              value={snmpTargetIp}
              onChange={(e) => setSnmpTargetIp(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={fieldBlockStyle}>
            <label>Community</label>
            <input
              value={snmpCommunity}
              onChange={(e) => setSnmpCommunity(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={fieldBlockStyle}>
            <label>Version</label>
            <select
              value={snmpVersion}
              onChange={(e) => setSnmpVersion(e.target.value)}
              style={inputStyle}
            >
              <option value="1">1</option>
              <option value="2c">2c</option>
            </select>
          </div>

          <div style={fieldBlockStyle}>
            <label>Port</label>
            <input
              type="number"
              value={snmpPort}
              onChange={(e) => setSnmpPort(Number(e.target.value))}
              style={inputStyle}
            />
          </div>

          <div style={fieldBlockStyle}>
            <label>Timeout</label>
            <input
              type="number"
              value={snmpTimeout}
              onChange={(e) => setSnmpTimeout(Number(e.target.value))}
              style={inputStyle}
            />
          </div>
        </div>

        <div style={{ marginTop: '1rem' }}>
          <button onClick={handleDiscoverSnmpInterfaces} style={buttonStyle} disabled={snmpLoading}>
            {snmpLoading ? '탐색 중...' : 'SNMP 인터페이스 탐색'}
          </button>
        </div>

        {snmpError && <p style={errorTextStyle}>{snmpError}</p>}

        {!snmpLoading && !snmpError && snmpInterfaces.length === 0 && (
          <p style={{ marginTop: '1rem' }}>아직 탐색 결과가 없습니다.</p>
        )}

        {!snmpLoading && snmpInterfaces.length > 0 && (
          <>
            <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <button onClick={toggleAllSnmpSelections} style={secondaryButtonStyle}>
                {selectedSnmpIndexes.length === snmpInterfaces.length ? '전체 해제' : '전체 선택'}
              </button>
              <div>
                탐색 결과 <strong>{snmpInterfaces.length}</strong>개 / 선택{' '}
                <strong>{selectedSnmpIndexes.length}</strong>개
              </div>
            </div>

            <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={thStyle}>Select</th>
                    <th style={thStyle}>Index</th>
                    <th style={thStyle}>ifDescr</th>
                    <th style={thStyle}>ifName</th>
                    <th style={thStyle}>ifAlias</th>
                    <th style={thStyle}>Admin Status</th>
                    <th style={thStyle}>Oper Status</th>
                  </tr>
                </thead>
                <tbody>
                  {snmpInterfaces.map((item) => (
                    <tr key={item.index}>
                      <td style={tdStyle}>
                        <input
                          type="checkbox"
                          checked={selectedSnmpIndexes.includes(item.index)}
                          onChange={() => toggleSnmpSelection(item.index)}
                        />
                      </td>
                      <td style={tdStyle}>{item.index}</td>
                      <td style={tdStyle}>{item.if_descr || '-'}</td>
                      <td style={tdStyle}>{item.if_name || '-'}</td>
                      <td style={tdStyle}>{item.if_alias || '-'}</td>
                      <td style={tdStyle}>{item.admin_status || '-'}</td>
                      <td style={tdStyle}>{item.oper_status || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section style={sectionStyle}>
        <h2 style={sectionTitleStyle}>4. Zabbix SNMP Item 생성</h2>

        <div style={infoBoxStyle}>
          <div>
            <strong>대상 hostid:</strong> {selectedHostId || '-'}
          </div>
          <div>
            <strong>대상 SNMP interfaceid:</strong>{' '}
            {selectedZabbixSnmpInterface?.interfaceid || '-'}
          </div>
        </div>

        <div style={{ marginTop: '1rem' }}>
          <button
            onClick={handleCreateSnmpItems}
            style={buttonStyle}
            disabled={createItemsLoading || !selectedZabbixSnmpInterface}
          >
            {createItemsLoading ? '생성 중...' : '선택한 인터페이스로 Zabbix SNMP Item 생성'}
          </button>
        </div>

        {createItemsError && <p style={errorTextStyle}>{createItemsError}</p>}

        {createdItems.length > 0 && (
          <div style={{ marginTop: '1rem' }}>
            <h3>생성된 Item</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={thStyle}>Item ID</th>
                    <th style={thStyle}>Name</th>
                    <th style={thStyle}>Key</th>
                    <th style={thStyle}>SNMP OID</th>
                  </tr>
                </thead>
                <tbody>
                  {createdItems.map((item) => (
                    <tr key={item.itemid}>
                      <td style={tdStyle}>{item.itemid}</td>
                      <td style={tdStyle}>{item.name}</td>
                      <td style={tdStyle}>{item.key_}</td>
                      <td style={tdStyle}>{item.snmp_oid}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

const pageStyle: CSSProperties = {
  maxWidth: '1280px',
  margin: '0 auto',
  padding: '2rem',
  fontFamily: 'sans-serif',
  color: '#222',
}

const headerStyle: CSSProperties = {
  marginBottom: '2rem',
}

const sectionStyle: CSSProperties = {
  marginTop: '1.5rem',
  padding: '1.25rem',
  border: '1px solid #ddd',
  borderRadius: '12px',
  backgroundColor: '#fff',
}

const sectionTitleStyle: CSSProperties = {
  marginTop: 0,
  marginBottom: '1rem',
}

const rowStyle: CSSProperties = {
  display: 'flex',
  gap: '1rem',
  alignItems: 'end',
  flexWrap: 'wrap',
}

const gridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
  gap: '1rem',
}

const fieldBlockStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.4rem',
}

const inputStyle: CSSProperties = {
  width: '100%',
  padding: '0.65rem 0.8rem',
  borderRadius: '8px',
  border: '1px solid #bbb',
  boxSizing: 'border-box',
}

const buttonStyle: CSSProperties = {
  padding: '0.75rem 1rem',
  borderRadius: '8px',
  border: '1px solid #2d5bd1',
  backgroundColor: '#3b6df0',
  color: '#fff',
  cursor: 'pointer',
}

const secondaryButtonStyle: CSSProperties = {
  padding: '0.65rem 0.9rem',
  borderRadius: '8px',
  border: '1px solid #999',
  backgroundColor: '#f5f5f5',
  cursor: 'pointer',
}

const tableStyle: CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  marginTop: '0.25rem',
}

const thStyle: CSSProperties = {
  textAlign: 'left',
  padding: '0.8rem',
  borderBottom: '1px solid #ddd',
  backgroundColor: '#f7f7f7',
  fontWeight: 600,
}

const tdStyle: CSSProperties = {
  padding: '0.8rem',
  borderBottom: '1px solid #eee',
}

const infoBoxStyle: CSSProperties = {
  padding: '0.9rem 1rem',
  borderRadius: '8px',
  backgroundColor: '#f8f9fb',
  border: '1px solid #e3e6eb',
  display: 'flex',
  gap: '1.5rem',
  flexWrap: 'wrap',
}

const successBoxStyle: CSSProperties = {
  padding: '0.9rem 1rem',
  borderRadius: '8px',
  backgroundColor: '#edf9f0',
  border: '1px solid #b7e2c1',
  color: '#1d6b35',
}

const warningBoxStyle: CSSProperties = {
  padding: '0.9rem 1rem',
  borderRadius: '8px',
  backgroundColor: '#fff7e6',
  border: '1px solid #f0d58a',
  color: '#8a5a00',
}

const errorTextStyle: CSSProperties = {
  color: 'crimson',
  marginTop: '1rem',
}

export default App