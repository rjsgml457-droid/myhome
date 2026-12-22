import { useState } from 'react'
import { sendJson } from '../../lib/api'
import { useSubmit } from '../../lib/useSubmit'

const REASONS = [
  ['spam', '광고나 도배'],
  ['abuse', '욕설이나 비방'],
  ['sexual', '음란한 내용'],
  ['privacy', '개인정보 노출'],
  ['other', '그 밖의 문제'],
]

// url: 신고할 글의 API 주소. onHidden: 신고가 쌓여 글이 숨겨졌을 때 부른다.
export default function ReportForm({ url, onHidden, onClose }) {
  const [reason, setReason] = useState('')
  const [done, setDone] = useState(false)
  const { sending, error, onSubmit } = useSubmit(async () => {
    const { hidden } = await sendJson('POST', `${url}/report`, { reason })
    if (hidden) onHidden()
    else setDone(true)
  })

  if (done) {
    return (
      <div className="review-form">
        <p className="review-hint" role="status">
          신고를 받았어요. 여러 사람이 신고하면 글이 자동으로 숨겨져요.
        </p>
        <div className="review-actions">
          <button type="button" className="btn-text" onClick={onClose} autoFocus>
            닫기
          </button>
        </div>
      </div>
    )
  }

  return (
    <form className="review-form" onSubmit={onSubmit}>
      <label className="review-label report-reason">
        신고하는 이유
        <select
          className="review-input"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          autoFocus
          required
        >
          <option value="" disabled>
            골라 주세요
          </option>
          {REASONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p className="review-error" role="alert">
          {error}
        </p>
      )}
      <div className="review-actions">
        <button type="submit" className="btn-primary" disabled={sending || !reason}>
          신고하기
        </button>
        <button type="button" className="btn-text" onClick={onClose}>
          취소
        </button>
      </div>
    </form>
  )
}
