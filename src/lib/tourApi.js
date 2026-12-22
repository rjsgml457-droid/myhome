import { BASE_URL, COMMON_PARAMS } from '../data/tourApiSpec'

// 개발 서버(vite.config.js)가 이 경로를 받아 인증키를 붙이고 공공데이터포털로 넘긴다.
const PROXY_PATH = '/tour-api'

function toQuery(values) {
  return new URLSearchParams(Object.entries(values).filter(([, v]) => v !== ''))
}

function today() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

export function defaultValues(endpoint) {
  const editable = [...endpoint.params, ...COMMON_PARAMS.filter((p) => p.name !== 'serviceKey')]
  return Object.fromEntries(editable.map((p) => [p.name, p.value === 'TODAY' ? today() : p.value]))
}

// 화면에 보여 줄 실제 주소. 인증키 자리는 비워 둔다.
export function displayUrl(endpoint, values) {
  return `${BASE_URL}/${endpoint.id}?serviceKey=인증키&${toQuery(values)}`
}

// 결과가 0건이면 items가 빈 문자열, 1건이면 item이 객체로 올 수 있어 항상 배열로 맞춘다.
export function toItems(body) {
  const item = body?.items?.item
  if (!item) return []
  return Array.isArray(item) ? item : [item]
}

// 인증 오류와 서비스 오류는 모양이 달라 한 형태로 맞춘다.
export function parseResponse(json) {
  const gateway = json?.OpenAPI_ServiceResponse?.cmmMsgHeader
  if (gateway) {
    return { error: { code: gateway.returnReasonCode, message: gateway.returnAuthMsg || gateway.errMsg } }
  }
  const { header, body } = json?.response ?? json ?? {}
  const code = header?.resultCode ?? json?.resultCode
  if (code !== '0000') {
    return { error: { code, message: header?.resultMsg ?? json?.resultMsg ?? '알 수 없는 응답이에요.' } }
  }
  return { items: toItems(body), totalCount: Number(body?.totalCount ?? 0) }
}

export async function callTourApi(endpoint, values, signal) {
  const res = await fetch(`${PROXY_PATH}/${endpoint.id}?${toQuery(values)}`, { signal })
  const raw = await res.text()
  try {
    const json = JSON.parse(raw)
    return { status: res.status, raw: JSON.stringify(json, null, 2), ...parseResponse(json) }
  } catch {
    // _type을 비우면 XML이 온다. 원문만 보여 준다.
    return { status: res.status, raw }
  }
}
