import { getJson } from './api'
import { toPeriod } from './period'

// TourAPI contenttypeid → 화면에 보여 줄 분류 이름
const TYPE_NAMES = {
  12: '관광지',
  14: '문화시설',
  15: '축제공연행사',
  25: '여행코스',
  28: '레포츠',
  32: '숙박',
  38: '쇼핑',
  39: '음식점',
}

// 서버가 ids를 한 번에 받는 최대 개수
const MAX_IDS = 100

export function toTour(item) {
  const tel = (item.tel ?? '').trim()
  const image = (item.firstimage ?? '').trim()
  return {
    ...item,
    image,
    // "서울특별시 종로구 사직로 161" → "서울 종로구"
    region: (item.addr1 ?? '')
      .split(' ')
      .slice(0, 2)
      .join(' ')
      .replace(/(통합특별시|특별자치도|특별자치시|특별시|광역시)/, ''),
    period: toPeriod(item.eventstartdate, item.eventenddate),
    typeName: TYPE_NAMES[item.contenttypeid] ?? '기타',
    tel,
    telText: tel || '전화번호 정보 없음',
  }
}

export async function fetchTours({ q = '', limit }, signal) {
  const params = new URLSearchParams({ limit })
  if (q) params.set('q', q)
  const { items, total } = await getJson(`/api/tours?${params}`, signal)
  return { items: items.map(toTour), total }
}

export async function fetchToursByIds(ids, signal) {
  const chunks = []
  for (let i = 0; i < ids.length; i += MAX_IDS) chunks.push(ids.slice(i, i + MAX_IDS))
  const results = await Promise.all(
    chunks.map((chunk) =>
      getJson(`/api/tours?${new URLSearchParams({ ids: chunk.join(','), limit: MAX_IDS })}`, signal),
    ),
  )
  return results.flatMap((r) => r.items.map(toTour))
}

export async function fetchTour(contentid, signal) {
  return toTour(await getJson(`/api/tours/${encodeURIComponent(contentid)}`, signal))
}
