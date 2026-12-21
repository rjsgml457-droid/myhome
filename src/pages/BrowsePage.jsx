import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import TourRow from '../components/TourRow'
import { searchTours, tours } from '../lib/tour'

export default function BrowsePage() {
  const [params, setParams] = useSearchParams()
  // 입력창 값은 이 화면의 상태로 들고, 주소(?q=)에는 따라 적어 둔다.
  // 주소에서 바로 읽으면 한글을 빠르게 칠 때 글자가 사라진다.
  const [q, setQ] = useState(params.get('q') ?? '')
  const keyword = q.trim()
  const shown = searchTours(tours, q)

  function onChange(e) {
    const value = e.target.value
    setQ(value)
    setParams(value ? { q: value } : {}, { replace: true })
  }

  function showAll() {
    setQ('')
    setParams({}, { replace: true })
  }

  return (
    <>
      <section className="band">
        <div className="wrap hero">
          <h1 className="disp hd">이번 주말, 어디로 출발할까요?</h1>
          <p className="lede">공공 여행 정보를 한곳에 모았어요. 가고 싶은 곳의 이름을 입력해 보세요.</p>
          <label htmlFor="q" className="field-label">
            도착지 이름
          </label>
          <input
            id="q"
            type="search"
            className="search"
            value={q}
            onChange={onChange}
            placeholder="예: 경복궁"
          />
        </div>
      </section>

      <main className="wrap main">
        {shown.length > 0 ? (
          <>
            <p className="result-text">
              {keyword ? `"${keyword}" 검색 결과 ${shown.length}곳` : `전체 ${shown.length}곳`}
            </p>
            <ul className="list">
              {shown.map((tour) => (
                <TourRow key={tour.contentid} tour={tour} />
              ))}
            </ul>
          </>
        ) : (
          <EmptyState
            title="검색 결과가 없어요"
            body={`"${keyword}"와 이름이 맞는 관광지를 찾지 못했어요. 다른 이름으로 검색하거나 전체 목록을 확인해 보세요.`}
            actionLabel="전체 보기"
            onAction={showAll}
          />
        )}
      </main>
    </>
  )
}
