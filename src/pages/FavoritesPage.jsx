import { useNavigate } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import TourRow from '../components/TourRow'
import { useFavorites } from '../lib/favoritesContext'
import { tours } from '../lib/tour'

export default function FavoritesPage() {
  const { favs } = useFavorites()
  const navigate = useNavigate()
  const shown = tours.filter((t) => favs.includes(t.contentid))

  return (
    <>
      <section className="band">
        <div className="wrap hero">
          <h1 className="disp hd">내 찜 목록</h1>
          <p className="lede">찜한 곳은 이 브라우저에 저장돼서 새로고침해도 그대로예요.</p>
        </div>
      </section>

      <main className="wrap main">
        {shown.length > 0 ? (
          <>
            <p className="result-text">찜한 곳 {shown.length}곳</p>
            <ul className="list">
              {shown.map((tour) => (
                <TourRow key={tour.contentid} tour={tour} />
              ))}
            </ul>
          </>
        ) : (
          <EmptyState
            title="아직 찜한 곳이 없어요"
            body="둘러보기에서 마음에 드는 곳의 찜하기 버튼을 눌러 보세요."
            actionLabel="전체 보기"
            onAction={() => navigate('/')}
          />
        )}
      </main>
    </>
  )
}
