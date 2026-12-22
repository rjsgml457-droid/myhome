import { useEffect, useState } from 'react'
import './ApiGuidePage.css'
import './BackendDataPage.css'

const DB_NAMES = { sqlite: '내 PC의 SQLite 파일 (임시)', postgresql: 'Supabase PostgreSQL' }

// 서버가 준 필드를 그대로 보여 준다.
const COLUMNS = [
  'contentid',
  'title',
  'contenttypeid',
  'addr1',
  'tel',
  'mapx',
  'mapy',
  'eventstartdate',
  'eventenddate',
  'rating_avg',
  'review_count',
  'firstimage',
  'overview',
]

async function getJson(url, signal) {
  const started = performance.now()
  const res = await fetch(url, { signal })
  const raw = await res.text()
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    // 백엔드가 꺼져 있으면 Vite가 JSON이 아닌 오류를 준다.
    data = { message: '백엔드 서버에 연결하지 못했어요. 서버가 켜져 있는지 확인하세요.' }
  }
  return { url, ok: res.ok, status: res.status, ms: Math.round(performance.now() - started), data }
}

function Cell({ value }) {
  if (value === null) return <span className="data-empty">null</span>
  if (value === '') return <span className="data-empty">빈 값</span>
  return value
}

export default function BackendDataPage() {
  const [q, setQ] = useState('')
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState(null)
  const [database, setDatabase] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    // 글자마다 부르지 않고 입력이 멈춘 뒤에 부른다.
    const timer = setTimeout(async () => {
      try {
        const query = `?${new URLSearchParams({ ...(q.trim() && { q: q.trim() }), limit: 200 })}`
        const [tours, health] = await Promise.all([
          getJson(`/api/tours${query}`, signal),
          getJson('/api/health', signal),
        ])
        setResult(tours)
        setDatabase(health.ok ? health.data.database : null)
      } catch {
        if (signal.aborted) return
        setDatabase(null)
        setResult({ ok: false, status: '-', ms: 0, url: '/api/tours', data: { message: '개발 서버에 연결하지 못했어요.' } })
      }
    }, 300)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [q, reload])

  return (
    <>
      <section className="band">
        <div className="wrap hero">
          <h1 className="disp hd">백엔드 데이터</h1>
          <p className="lede">
            FastAPI 서버를 호출해서 받은 값을 그대로 보여 줘요. 이 화면은 개발 서버에서만 보여요.
          </p>
          <label htmlFor="data-q" className="field-label">
            이름 검색 (서버의 q 변수)
          </label>
          <input
            id="data-q"
            type="search"
            className="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="예: 시장"
          />
        </div>
      </section>

      <main className="wrap main data-main">
        <div className="data-status" aria-live="polite">
          {result ? (
            <>
              <code>GET {decodeURIComponent(result.url)}</code>
              <span>HTTP {result.status}</span>
              <span>{result.ms}ms</span>
              {result.ok && <span>전체 {result.data.total}건</span>}
              {database && <span>DB: {DB_NAMES[database] ?? database}</span>}
            </>
          ) : (
            <span>불러오는 중…</span>
          )}
          <button type="button" className="btn-primary" onClick={() => setReload((n) => n + 1)}>
            다시 호출
          </button>
        </div>

        {result && !result.ok && <p className="api-alert">{result.data.message}</p>}
        {result?.ok && result.data.items.length === 0 && <p>조건에 맞는 데이터가 없어요.</p>}
        {result?.ok && result.data.items.length > 0 && (
          <div className="api-scroll" tabIndex={0} role="region" aria-label="여행지 데이터 표">
            <table className="api-table data-table">
              <thead>
                <tr>
                  {COLUMNS.map((name) => (
                    <th key={name} scope="col">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.data.items.map((row) => (
                  <tr key={row.contentid}>
                    {COLUMNS.map((name) => (
                      <td key={name} className={`col-${name}`}>
                        <Cell value={row[name]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  )
}
