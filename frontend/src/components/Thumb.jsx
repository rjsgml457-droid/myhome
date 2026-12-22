import { useState } from 'react'

// firstimage가 비어 있거나 불러오지 못하면 회색 자리표시를 보여 준다.
export default function Thumb({ tour, large = false }) {
  const [failed, setFailed] = useState(false)
  const showImage = tour.image && !failed

  return (
    <div className="tile">
      {showImage ? (
        <img src={tour.image} alt={tour.title} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <div className={large ? 'tile-empty tile-empty-lg' : 'tile-empty'}>
          <svg
            width={large ? 32 : 24}
            height={large ? 32 : 24}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#3F4651"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <circle cx="9" cy="10" r="1.6" />
            <path d="M21 16l-5-5-8 9" />
          </svg>
          이미지 준비 중
        </div>
      )}
    </div>
  )
}
