import { useState } from 'react'
import { sendJson } from '../../lib/api'
import { useSubmit } from '../../lib/useSubmit'
import AuthorFields from './AuthorFields'
import PasswordField from './PasswordField'
import StarPicker from './StarPicker'

// review가 있으면 고치기, 없으면 새로 쓰기
export default function ReviewForm({ contentid, review, onSaved, onCancel }) {
  const [rating, setRating] = useState(review?.rating ?? 0)
  const [body, setBody] = useState(review?.body ?? '')
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')

  const { sending, error, onSubmit } = useSubmit(async () => {
    const saved = review
      ? await sendJson('PATCH', `/api/reviews/${review.id}`, { password, rating, body })
      : await sendJson('POST', `/api/tours/${contentid}/reviews`, { nickname, password, rating, body })
    if (!review) {
      setRating(0)
      setBody('')
      setPassword('')
    }
    onSaved(saved)
  })

  return (
    <form className={review ? 'review-form' : 'review-form review-new'} onSubmit={onSubmit}>
      <StarPicker value={rating} onChange={setRating} />
      <label className="review-label">
        후기
        <textarea
          className="review-input"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          maxLength={1000}
          placeholder="다녀온 느낌이나 알려 주고 싶은 점을 적어 주세요"
          required
        />
      </label>
      {review ? (
        <PasswordField value={password} onChange={setPassword} />
      ) : (
        <AuthorFields
          nickname={nickname}
          password={password}
          onNickname={setNickname}
          onPassword={setPassword}
        />
      )}
      {error && (
        <p className="review-error" role="alert">
          {error}
        </p>
      )}
      <div className="review-actions">
        <button type="submit" className="btn-primary" disabled={sending || !body.trim()}>
          {review ? '고친 내용 저장' : '후기 남기기'}
        </button>
        {onCancel && (
          <button type="button" className="btn-text" onClick={onCancel}>
            취소
          </button>
        )}
      </div>
    </form>
  )
}
