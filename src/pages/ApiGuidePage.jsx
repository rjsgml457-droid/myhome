import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Thumb from '../components/Thumb'
import {
  BASE_URL,
  COMMON_PARAMS,
  ENDPOINTS,
  ERRORS,
  GROUPS,
  PORTAL_URL,
} from '../data/tourApiSpec'
import { toTour } from '../lib/tour'
import { callTourApi, defaultValues, displayUrl } from '../lib/tourApi'
import './ApiGuidePage.css'

const SCREEN_MAP = [
  { screen: '둘러보기 첫 목록', api: 'areaBasedList2', note: '목록 응답에는 소개(overview)가 없어요. 그래서 백엔드가 상세까지 미리 받아 DB에 저장해 둬요.' },
  { screen: '이름 검색', api: 'searchKeyword2', note: 'keyword에 검색어를 넣어요. 글자마다 부르지 말고 입력이 멈춘 뒤에 불러야 호출 수를 아껴요.' },
  { screen: '상세 화면', api: 'detailCommon2', note: '소개와 홈페이지는 여기서만 와요. 목록의 contentid를 contentId로 넘겨요.' },
  { screen: '상세의 이용시간·쉬는 날', api: 'detailIntro2', note: 'contentId와 contentTypeId를 함께 넣어요. 타입마다 필드 이름이 달라요.' },
  { screen: '지역 필터', api: 'ldongCode2', note: '예전 areacode는 삭제 예정이고 실제 응답에서도 비어 있어요. lDongRegnCd를 써야 해요.' },
]

const EXAMPLE = {
  contentid: '126508',
  contenttypeid: '12',
  title: '경복궁',
  addr1: '서울특별시 종로구 사직로 161',
  tel: '02-3700-3900',
  mapx: '126.9769',
  mapy: '37.5796',
  overview: '조선 시대의 법궁으로…',
}

// 명세의 필드 이름에 가상 데이터를 채운 예시. 실제 응답 값이 아니다.
function exampleResponse(endpoint) {
  const isCode = endpoint.group === 'code'
  const known = isCode ? {} : EXAMPLE
  const all = [...endpoint.fields, ...(endpoint.typedFields?.[0].fields ?? [])]
  const item = Object.fromEntries(all.map((f) => [f.name, known[f.name] ?? '']))
  return JSON.stringify(
    {
      response: {
        header: { resultCode: '0000', resultMsg: 'OK' },
        body: { items: { item: [item] }, numOfRows: 5, pageNo: 1, totalCount: 1 },
      },
    },
    null,
    2,
  )
}

function FieldTable({ caption, rows }) {
  return (
    <table className="api-table">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">필드</th>
          <th scope="col">뜻</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((f) => (
          <tr key={f.name} className={f.desc.startsWith('삭제 예정') ? 'is-legacy' : undefined}>
            <th scope="row">
              <code>{f.name}</code>
            </th>
            <td>{f.desc}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ParamField({ param, value, onChange }) {
  const id = `p-${param.name}`
  return (
    <div className="api-param">
      <label htmlFor={id}>
        <code>{param.name}</code>
        {param.required && <span className="api-required">필수</span>}
      </label>
      <input
        id={id}
        value={value}
        required={param.required}
        aria-describedby={`${id}-desc`}
        onChange={(e) => onChange(param.name, e.target.value)}
      />
      <p id={`${id}-desc`}>{param.desc}</p>
    </div>
  )
}

function Result({ result }) {
  const cards = (result.items ?? []).filter((item) => item.contentid && item.title)
  const known = result.error && ERRORS.find((e) => e.code === result.error.code)

  return (
    <>
      {result.error && (
        <div className="api-alert">
          <strong>
            호출 실패{result.error.code ? ` (코드 ${result.error.code})` : ''}: {result.error.message}
          </strong>
          {known && <p>{known.fix}</p>}
        </div>
      )}
      {result.items && (
        <p className="result-text">
          전체 {result.totalCount.toLocaleString()}건 중 {result.items.length}건을 받았어요.
        </p>
      )}
      {cards.length > 0 && (
        <ul className="api-cards">
          {cards.map((item) => {
            const tour = toTour({ ...item, addr1: item.addr1 ?? '' })
            return (
              <li key={tour.contentid}>
                <Thumb tour={tour} />
                <strong>{tour.title}</strong>
                <span>{tour.region || '주소 정보 없음'}</span>
              </li>
            )
          })}
        </ul>
      )}
      <h4>받은 원문 (HTTP {result.status})</h4>
      <pre className="api-code" tabIndex={0}>
        {result.raw}
      </pre>
    </>
  )
}

function EndpointPanel({ endpoint }) {
  const [values, setValues] = useState(() => defaultValues(endpoint))
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const request = useRef(null)

  useEffect(() => () => request.current?.abort(), [])

  const setValue = (name, value) => setValues((prev) => ({ ...prev, [name]: value }))

  async function onSubmit(e) {
    e.preventDefault()
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    try {
      setResult(await callTourApi(endpoint, values, controller.signal))
    } catch {
      if (controller.signal.aborted) return
      setResult({ status: '-', raw: '', error: { message: '서버에 연결하지 못했어요. 인터넷 연결을 확인하세요.' } })
    }
    setLoading(false)
  }

  const common = COMMON_PARAMS.filter((p) => p.name !== 'serviceKey')

  return (
    <article className="api-panel">
      <h2 className="disp">{endpoint.name}</h2>
      <p className="api-path">
        <span>GET</span> <code>/{endpoint.id}</code>
      </p>
      <p>{endpoint.use}</p>
      {endpoint.note && <p className="api-note">{endpoint.note}</p>}

      <h3>요청 변수</h3>
      <form onSubmit={onSubmit}>
        <div className="api-params">
          {endpoint.params.map((p) => (
            <ParamField key={p.name} param={p} value={values[p.name]} onChange={setValue} />
          ))}
        </div>
        <details>
          <summary>공통 변수 {common.length}개 (모든 기능에 똑같이 들어가요)</summary>
          <div className="api-params">
            {common.map((p) => (
              <ParamField key={p.name} param={p} value={values[p.name]} onChange={setValue} />
            ))}
          </div>
        </details>
        {endpoint.legacy && (
          <p className="api-hint">
            삭제 예정이라 뺀 변수: <code>{endpoint.legacy.join(', ')}</code>
          </p>
        )}
        <h4>만들어진 요청 주소</h4>
        <pre className="api-code api-url" tabIndex={0}>
          {displayUrl(endpoint, values)}
        </pre>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? '불러오는 중…' : '실제로 호출해 보기'}
        </button>
      </form>

      <div aria-live="polite">
        {result && (
          <section>
            <h3>호출 결과</h3>
            <Result result={result} />
          </section>
        )}
      </div>

      <h3>응답 구조</h3>
      <FieldTable
        caption={endpoint.typedFields ? '공통 필드' : 'response.body.items.item 안의 필드'}
        rows={endpoint.fields}
      />
      {endpoint.typedFields?.map((group) => (
        <details key={group.type}>
          <summary>
            {group.type} 필드 {group.fields.length}개
          </summary>
          <FieldTable caption={group.type} rows={group.fields} />
        </details>
      ))}
      <details>
        <summary>예시 응답 보기 (명세에 가상 데이터를 채운 것)</summary>
        <pre className="api-code" tabIndex={0}>
          {exampleResponse(endpoint)}
        </pre>
      </details>
    </article>
  )
}

export default function ApiGuidePage() {
  const [params, setParams] = useSearchParams()
  const endpoint = ENDPOINTS.find((e) => e.id === params.get('api')) ?? ENDPOINTS[0]
  const select = (id) => setParams({ api: id }, { replace: true })

  return (
    <>
      <section className="band">
        <div className="wrap hero">
          <h1 className="disp hd">관광정보 API 미리보기</h1>
          <p className="lede">
            한국관광공사 국문 관광정보 서비스의 기능 {ENDPOINTS.length}개를 살펴보고 바로 호출해 볼 수 있어요. 이
            화면은 개발 서버에서만 보여요.
          </p>
          <code className="api-base">{BASE_URL}</code>
        </div>
      </section>

      <main className="wrap main api-main">
        <section>
          <h2 className="disp">시작하기</h2>
          <ol className="api-steps">
            <li>
              <a href={PORTAL_URL} target="_blank" rel="noreferrer">
                공공데이터포털
              </a>
              에서 활용신청을 해요. 개발 계정은 자동 승인이고, 신청 가능 트래픽은 1,000건이에요.
            </li>
            <li>
              <code>.env.example</code>을 <code>.env.local</code>로 복사하고 <code>TOUR_API_KEY</code>에 인증키를 넣어요.
            </li>
            <li>아래에서 기능을 고르고 "실제로 호출해 보기"를 눌러요.</li>
          </ol>
        </section>

        <section>
          <h2 className="disp">우리 화면에는 이렇게 써요</h2>
          <div className="api-scroll">
            <table className="api-table api-map">
              <thead>
                <tr>
                  <th scope="col">화면</th>
                  <th scope="col">기능</th>
                  <th scope="col">알아둘 점</th>
                </tr>
              </thead>
              <tbody>
                {SCREEN_MAP.map((row) => (
                  <tr key={row.api}>
                    <th scope="row">{row.screen}</th>
                    <td>
                      <a href="#explorer" className="api-link" onClick={() => select(row.api)}>
                        {row.api}
                      </a>
                    </td>
                    <td>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="explorer" className="api-explorer">
          <nav className="api-nav" aria-label="API 기능">
            {GROUPS.map((group) => (
              <div key={group.id}>
                <h3>{group.name}</h3>
                {ENDPOINTS.filter((e) => e.group === group.id).map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    aria-current={e.id === endpoint.id ? 'true' : undefined}
                    onClick={() => select(e.id)}
                  >
                    {e.name}
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <EndpointPanel key={endpoint.id} endpoint={endpoint} />
        </section>

        <section>
          <h2 className="disp">오류 코드</h2>
          <div className="api-scroll">
            <table className="api-table">
              <thead>
                <tr>
                  <th scope="col">코드</th>
                  <th scope="col">이름</th>
                  <th scope="col">확인할 것</th>
                </tr>
              </thead>
              <tbody>
                {ERRORS.map((e) => (
                  <tr key={e.code}>
                    <th scope="row">{e.code}</th>
                    <td>
                      <code>{e.name}</code>
                    </td>
                    <td>{e.fix}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  )
}
