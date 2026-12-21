import data from '../data/mockTours.json'

// TourAPI contenttypeid → 화면에 보여 줄 분류 이름
const TYPE_NAMES = {
  12: '관광지',
  14: '문화시설',
  15: '축제공연행사',
  39: '음식점',
}

// 내일 실제 API 응답도 이 함수를 통과시키면 화면 코드는 그대로 쓸 수 있다.
export function toTour(item) {
  const tel = (item.tel ?? '').trim()
  const image = (item.firstimage ?? '').trim()
  return {
    ...item,
    image,
    // "서울특별시 종로구 사직로 161" → "서울 종로구"
    region: item.addr1
      .split(' ')
      .slice(0, 2)
      .join(' ')
      .replace(/(특별자치도|특별시|광역시)/, ''),
    typeName: TYPE_NAMES[item.contenttypeid] ?? '기타',
    tel,
    telText: tel || '전화번호 정보 없음',
  }
}

export const tours = data.items.map(toTour)

export function findTour(contentid) {
  return tours.find((t) => t.contentid === contentid)
}

export function searchTours(list, keyword) {
  const kw = keyword.trim()
  return kw ? list.filter((t) => t.title.includes(kw)) : list
}
