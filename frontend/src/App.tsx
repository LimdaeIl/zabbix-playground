import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import './App.css'
import { fetchHostInterfaces, fetchHosts } from './api/zabbix'
import type { ZabbixHost, ZabbixHostInterface } from './types/zabbix'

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

  useEffect(() => {
    const loadHosts = async () => {
      try {
        setHostsLoading(true)
        setHostsError('')

        const data = await fetchHosts()
        setHosts(data)

        if (data.length > 0) {
          setSelectedHostId(data[0].hostid)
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

  return (
    <div
      style={{
        maxWidth: '1100px',
        margin: '0 auto',
        padding: '2rem',
        fontFamily: 'sans-serif',
      }}
    >
      <h1>Zabbix Playground</h1>
      <p>호스트와 인터페이스를 조회하는 첫 번째 UI입니다.</p>

      <section
        style={{
          marginTop: '2rem',
          padding: '1.25rem',
          border: '1px solid #ddd',
          borderRadius: '12px',
        }}
      >
        <h2>호스트 선택</h2>

        {hostsLoading && <p>호스트 목록 불러오는 중...</p>}
        {hostsError && <p style={{ color: 'crimson' }}>{hostsError}</p>}

        {!hostsLoading && !hostsError && (
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <label htmlFor="host-select">호스트</label>
            <select
              id="host-select"
              value={selectedHostId}
              onChange={(e) => setSelectedHostId(e.target.value)}
              style={{
                minWidth: '320px',
                padding: '0.6rem 0.8rem',
                borderRadius: '8px',
                border: '1px solid #bbb',
              }}
            >
              {hosts.map((host) => (
                <option key={host.hostid} value={host.hostid}>
                  {host.name || host.host} (hostid: {host.hostid})
                </option>
              ))}
            </select>

            <div>
              <strong>선택된 호스트:</strong>{' '}
              {selectedHost ? `${selectedHost.name || selectedHost.host}` : '-'}
            </div>
          </div>
        )}
      </section>

      <section
        style={{
          marginTop: '2rem',
          padding: '1.25rem',
          border: '1px solid #ddd',
          borderRadius: '12px',
        }}
      >
        <h2>인터페이스 목록</h2>

        {interfacesLoading && <p>인터페이스 목록 불러오는 중...</p>}
        {interfacesError && <p style={{ color: 'crimson' }}>{interfacesError}</p>}

        {!interfacesLoading && !interfacesError && interfaces.length === 0 && (
          <p>표시할 인터페이스가 없습니다.</p>
        )}

        {!interfacesLoading && !interfacesError && interfaces.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                marginTop: '1rem',
              }}
            >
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
        )}
      </section>

      <section
        style={{
          marginTop: '2rem',
          padding: '1.25rem',
          border: '1px solid #ddd',
          borderRadius: '12px',
        }}
      >
        <h2>다음 단계</h2>
        <ol>
          <li>SNMP walk 결과 조회 API 추가</li>
          <li>인터페이스명 / OID 후보를 프론트에 표시</li>
          <li>사용자가 선택한 항목을 Zabbix item.create 로 생성</li>
          <li>Alerts → Scripts 실행 화면 추가</li>
        </ol>
      </section>
    </div>
  )
}

const thStyle: CSSProperties = {
  textAlign: 'left',
  padding: '0.8rem',
  borderBottom: '1px solid #ddd',
  backgroundColor: '#f7f7f7',
}

const tdStyle: CSSProperties = {
  padding: '0.8rem',
  borderBottom: '1px solid #eee',
}

export default App