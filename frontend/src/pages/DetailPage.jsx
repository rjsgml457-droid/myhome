import { useLocation, useNavigate, useParams } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import FavButton from '../components/FavButton'
import LoadError from '../components/LoadError'
import PeriodStatus from '../components/PeriodStatus'
import ReviewSection from '../components/reviews/ReviewSection'
import Thumb from '../components/Thumb'
import { useLoad } from '../lib/api'
import { fetchTour } from '../lib/tour'

// 다른 여행지로 옮겨 가면 새로 시작해, 앞의 여행지가 잠깐 보이지 않게 한다.
export default function DetailPage() {
  const { contentid } = useParams()
  return <Detail key={contentid} contentid={contentid} />
}

function Detail({ contentid }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { data: tour, error, retry } = useLoad(`tour:${contentid}`, (signal) => fetchTour(contentid, signal))

  // 앞 화면이 이 사이트 안에 있으면 그곳(검색 결과, 찜 목록)으로, 아니면 목록으로 돌아간다.
  const goBack = () => (location.key !== 'default' ? navigate(-1) : navigate('/'))

  return (
    <>
      <section className="band">
        <div className="wrap hero hero-back">
          <button type="button" className="back" onClick={goBack}>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 6l-6 6 6 6" />
            </svg>
            목록으로
          </button>
        </div>
      </section>

      <main className="wrap main">
        {tour ? (
          <>
            <article className="row detail">
              <div className="detail-body">
                <div className="row-region">{tour.region}</div>
                <h1 className="disp hd detail-title">{tour.title}</h1>
                <p className="detail-overview">{tour.overview}</p>
                <dl className="facts">
                  <dt>분류</dt>
                  <dd>{tour.typeName}</dd>
                  {tour.period && (
                    <>
                      <dt>기간</dt>
                      <dd className="period">
                        <PeriodStatus status={tour.period.status} />
                        {tour.period.text}
                      </dd>
                    </>
                  )}
                  <dt>주소</dt>
                  <dd className={tour.addr1 ? '' : 'is-muted'}>{tour.addr1 || '주소 정보 없음'}</dd>
                  <dt>전화</dt>
                  <dd className={tour.tel ? '' : 'is-muted'}>{tour.telText}</dd>
                </dl>
              </div>
              <div className="stub stub-detail">
                <span className="notch n1" />
                <span className="notch n2" />
                <Thumb tour={tour} large />
                <FavButton tour={tour} />
              </div>
            </article>
            <ReviewSection tour={tour} onChange={retry} />
          </>
        ) : error?.code === 'not_found' ? (
          <EmptyState
            title="관광지를 찾을 수 없어요"
            body="주소가 바뀌었거나 없는 관광지예요. 목록에서 다시 골라 주세요."
            actionLabel="전체 보기"
            onAction={() => navigate('/')}
          />
        ) : error ? (
          <LoadError error={error} onRetry={retry} />
        ) : (
          <p className="result-text">불러오는 중…</p>
        )}
      </main>
    </>
  )
}
