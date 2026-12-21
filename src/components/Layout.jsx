import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useFavorites } from '../lib/favoritesContext'

export default function Layout() {
  const { favs } = useFavorites()
  const { pathname } = useLocation()
  const onFavorites = pathname === '/favorites'

  return (
    <div className="page">
      <div className="band band-nav">
        <div className="wrap nav-row">
          <NavLink to="/" className="brand disp">
            주말출발
          </NavLink>
          <nav className="tabs" aria-label="화면 전환">
            <NavLink to="/" className={onFavorites ? 'tab' : 'tab is-active'}>
              둘러보기
            </NavLink>
            <NavLink to="/favorites" className={onFavorites ? 'tab is-active' : 'tab'}>
              찜 목록
              <span className="badge">{favs.length}</span>
            </NavLink>
          </nav>
        </div>
      </div>

      <Outlet />

      <footer className="footer">
        화면 속 관광지 정보는 한국관광공사 TourAPI 형식을 따른 가상 데이터입니다.
      </footer>
    </div>
  )
}
