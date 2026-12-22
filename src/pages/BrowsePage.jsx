import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import LoadError from '../components/LoadError'
import TourRow from '../components/TourRow'
import { useLoad } from '../lib/api'
import { fetchTours } from '../lib/tour'

const PAGE_SIZE = 20
const MAX_SHOWN = 200 // 서버가 한 번에 주는 최대 개수

export default function BrowsePage() {
  const [params, setParams] = useSearchParams()
  // 입력창 값은 이 화면의 상태로 들고, 주소(?q=)에는 따라 적어 둔다.
  // 주소에서 바로 읽으면 한글을 빠르게 칠 때 글자가 사라진다.
  const [q, setQ] = useState(params.get('q') ?? '')
  const [keyword, setKeyword] = useState(q.trim())
  const pages = Math.max(1, Math.trunc(Number(params.get('page'))) || 1)
  const limit = Math.min(pages * PAGE_SIZE, MAX_SHOWN)

  // 글자마다 부르지 않고 입력이 멈춘 뒤에 검색한다.
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(q.trim()), 300)
    return () => clearTimeout(timer)
  }, [q])

  const { data, error, loading, retry } = useLoad(`tours:${limit}:${keyword}`, async (signal) => ({
    keyword,
    ...(await fetchTours({ q: keyword, limit }, signal)),
  }))

  function onChange(e) {
    const value = e.target.value
    setQ(value)
    setParams(value ? { q: value } : {}, { replace: true })
  }

  function showAll() {
    setQ('')
    setKeyword('')
    setParams({}, { replace: true })
  }

  function showMore() {
    setParams({ ...(q && { q }), page: pages + 1 }, { replace: true })
  }

  let content
  if (error) {
    content = <LoadError error={error} onRetry={retry} />
  } else if (!data) {
    content = <p className="result-text">불러오는 중…</p>
  } else if (data.total === 0) {
    content = (
      <EmptyState
        title="검색 결과가 없어요"
        body={`"${data.keyword}"와 이름이 맞는 관광지를 찾지 못했어요. 다른 이름으로 검색하거나 전체 목록을 확인해 보세요.`}
        actionLabel="전체 보기"
        onAction={showAll}
      />
    )
  } else {
    content = (
      <>
        <p className="result-text">
          {data.keyword ? `"${data.keyword}" 검색 결과 ${data.total}곳` : `전체 ${data.total}곳`}
        </p>
        <ul className="list">
          {data.items.map((tour) => (
            <TourRow key={tour.contentid} tour={tour} />
          ))}
        </ul>
        {data.items.length < Math.min(data.total, MAX_SHOWN) && (
          <button type="button" className="btn-primary more" onClick={showMore} disabled={loading}>
            {loading ? '불러오는 중…' : `더 보기 (${data.items.length}/${data.total})`}
          </button>
        )}
      </>
    )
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

      <main className="wrap main" aria-busy={loading}>
        {content}
      </main>
    </>
  )
}
