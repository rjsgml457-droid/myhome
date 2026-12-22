import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useFavorites } from '../lib/favoritesContext'

export default function Layout() {
  const { favs } = useFavorites()
  const { pathname } = useLocation()
  const onFavorites = pathname === '/favorites'
  const onApiGuide = pathname === '/api-guide'
  const onBackendData = pathname === '/backend-data'
  const onBrowse = !onFavorites && !onApiGuide && !onBackendData

  return (
    <div className="page">
      <div className="band band-nav">
        <div className="wrap nav-row">
          <NavLink to="/" className="brand disp">
            주말출발
          </NavLink>
          <nav className="tabs" aria-label="화면 전환">
            <NavLink to="/" className={onBrowse ? 'tab is-active' : 'tab'}>
              둘러보기
            </NavLink>
            <NavLink to="/favorites" className={onFavorites ? 'tab is-active' : 'tab'}>
              찜 목록
              <span className="badge">{favs.length}</span>
            </NavLink>
            {import.meta.env.DEV && (
              <>
                <NavLink to="/api-guide" className={onApiGuide ? 'tab is-active' : 'tab'}>
                  API 미리보기
                </NavLink>
                <NavLink to="/backend-data" className={onBackendData ? 'tab is-active' : 'tab'}>
                  백엔드 데이터
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </div>

      <Outlet />

      <footer className="footer">
        관광 정보와 사진 출처: 한국관광공사 TourAPI (공공누리 제1유형·제3유형)
      </footer>
    </div>
  )
}
