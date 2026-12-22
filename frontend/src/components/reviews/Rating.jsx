// 여행지의 평균 별점. 후기가 없으면 아무것도 보여 주지 않는다.
export default function Rating({ tour }) {
  if (!tour.review_count) return null
  return (
    <span className="rating">
      <span className="star" aria-hidden="true">
        ★
      </span>
      <span className="sr">평균 별점 </span>
      {tour.rating_avg.toFixed(1)} <span className="rating-count">후기 {tour.review_count}개</span>
    </span>
  )
}
