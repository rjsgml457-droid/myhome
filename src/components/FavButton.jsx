import { useFavorites } from '../lib/favoritesContext'

export default function FavButton({ tour }) {
  const { favs, toggle } = useFavorites()
  const faved = favs.includes(tour.contentid)

  return (
    <button
      type="button"
      className={faved ? 'fav-btn is-on' : 'fav-btn'}
      aria-pressed={faved}
      onClick={() => toggle(tour.contentid)}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill={faved ? '#101B2D' : 'none'}
        stroke="#101B2D"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 3h12v18l-6-4-6 4z" />
      </svg>
      {faved ? '찜 완료' : '찜하기'}
      <span className="sr">: {tour.title}</span>
    </button>
  )
}
