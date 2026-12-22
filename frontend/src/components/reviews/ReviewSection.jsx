import { errorText } from '../../lib/api'
import { useFeed } from '../../lib/useFeed'
import Rating from './Rating'
import ReviewForm from './ReviewForm'
import ReviewItem from './ReviewItem'
import './reviews.css'

// onChange: 별점 평균과 후기 수가 바뀌었을 때 여행지를 다시 부른다.
export default function ReviewSection({ tour, onChange }) {
  const feed = useFeed(`/api/tours/${encodeURIComponent(tour.contentid)}/reviews`, 'before_id', {
    newestFirst: true,
  })

  const save = (review) => {
    feed.put(review)
    onChange()
  }

  return (
    <section className="reviews" aria-labelledby="reviews-title">
      <div className="reviews-top">
        <h2 id="reviews-title" className="disp">
          다녀온 사람들의 후기
        </h2>
        <Rating tour={tour} />
      </div>

      <ReviewForm contentid={tour.contentid} onSaved={save} />

      {feed.items.length > 0 && (
        <ul className="review-list">
          {feed.items.map((review) => (
            <ReviewItem
              key={review.id}
              review={review}
              onSaved={save}
              onRemoved={(id) => {
                feed.remove(id)
                onChange()
              }}
              onCount={(n) => feed.put({ ...review, comment_count: review.comment_count + n })}
            />
          ))}
        </ul>
      )}
      {!feed.loading && !feed.error && feed.items.length === 0 && (
        <p className="result-text">아직 후기가 없어요. 첫 후기를 남겨 주세요.</p>
      )}
      {feed.error && (
        <p className="review-error" role="alert">
          {errorText(feed.error)}
        </p>
      )}
      {(feed.hasMore || feed.error) && (
        <button type="button" className="btn-primary more" onClick={feed.loadMore} disabled={feed.loading}>
          {feed.loading ? '불러오는 중…' : feed.error ? '다시 시도' : '후기 더 보기'}
        </button>
      )}
    </section>
  )
}
