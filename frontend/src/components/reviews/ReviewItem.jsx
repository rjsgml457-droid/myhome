import { useState } from 'react'
import { sendJson } from '../../lib/api'
import { dateText } from '../../lib/dates'
import Comments from './Comments'
import DeleteForm from './DeleteForm'
import ReportForm from './ReportForm'
import ReviewForm from './ReviewForm'

export default function ReviewItem({ review, onSaved, onRemoved, onCount }) {
  const [mode, setMode] = useState('view') // view, edit, delete, report
  const [showComments, setShowComments] = useState(false)

  async function remove(password) {
    await sendJson('POST', `/api/reviews/${review.id}/delete`, { password })
    onRemoved(review.id)
  }

  return (
    <li className="review">
      <div className="review-head">
        <span className="stars">
          <span className="sr">별점 {review.rating}점</span>
          <span aria-hidden="true">
            {'★'.repeat(review.rating)}
            <span className="stars-off">{'★'.repeat(5 - review.rating)}</span>
          </span>
        </span>
        <strong>{review.nickname}</strong>
        <time dateTime={review.created_at}>
          {dateText(review.created_at)}
          {review.updated_at && ' (고침)'}
        </time>
      </div>

      {mode === 'edit' ? (
        <ReviewForm
          review={review}
          onSaved={(saved) => {
            onSaved(saved)
            setMode('view')
          }}
          onCancel={() => setMode('view')}
        />
      ) : (
        <p className="review-body">{review.body}</p>
      )}

      {mode === 'delete' && (
        <DeleteForm
          message="달린 댓글도 함께 지워지고, 되돌릴 수 없어요."
          onDelete={remove}
          onCancel={() => setMode('view')}
        />
      )}

      {mode === 'report' && (
        <ReportForm
          url={`/api/reviews/${review.id}`}
          onHidden={() => onRemoved(review.id)}
          onClose={() => setMode('view')}
        />
      )}

      {mode === 'view' && (
        <div className="review-actions">
          <button
            type="button"
            className="btn-text"
            aria-expanded={showComments}
            onClick={() => setShowComments(!showComments)}
          >
            댓글 {review.comment_count}
          </button>
          <button type="button" className="btn-text" onClick={() => setMode('edit')}>
            고치기<span className="sr">: {review.nickname}의 후기</span>
          </button>
          <button type="button" className="btn-text" onClick={() => setMode('delete')}>
            삭제<span className="sr">: {review.nickname}의 후기</span>
          </button>
          <button type="button" className="btn-text btn-quiet" onClick={() => setMode('report')}>
            신고<span className="sr">: {review.nickname}의 후기</span>
          </button>
        </div>
      )}

      {showComments && <Comments review={review} onCount={onCount} />}
    </li>
  )
}
