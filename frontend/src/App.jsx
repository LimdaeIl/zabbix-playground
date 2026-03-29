import "./App.css";

function App() {
  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <h1>Zabbix Playground</h1>
      <p>Frontend is running.</p>

      <section style={{ marginTop: "2rem" }}>
        <h2>Next steps</h2>
        <ol>
          <li>Zabbix API 연결</li>
          <li>SNMP walk 테스트</li>
          <li>인터페이스/OID 목록 표시</li>
          <li>사용자 선택 후 Zabbix item 생성</li>
        </ol>
      </section>
    </div>
  );
}

export default App;
