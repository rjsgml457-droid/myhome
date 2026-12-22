// "2026-12-20"(우리 서버)과 "20261220"(TourAPI)을 모두 받는다.
const digits = (value) => {
  const text = (value ?? '').replaceAll('-', '')
  return /^\d{8}$/.test(text) ? text : ''
}

const dayText = (ymd, withYear) =>
  `${withYear ? `${ymd.slice(0, 4)}년 ` : ''}${Number(ymd.slice(4, 6))}월 ${Number(ymd.slice(6))}일`

// 보는 사람의 시간대와 상관없이 한국 날짜로 비교한다.
const todayInKorea = () =>
  digits(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date()))

// 축제가 아니거나 날짜를 모르면 null
export function toPeriod(startDate, endDate, today = todayInKorea()) {
  const start = digits(startDate)
  const end = digits(endDate)
  if (!start || !end) return null
  const sameYear = start.slice(0, 4) === end.slice(0, 4)
  return {
    text: start === end ? dayText(start, true) : `${dayText(start, true)} ~ ${dayText(end, !sameYear)}`,
    // 8자리 숫자 문자열이라 글자 순서가 날짜 순서와 같다.
    status: today < start ? 'upcoming' : today > end ? 'ended' : 'ongoing',
  }
}
