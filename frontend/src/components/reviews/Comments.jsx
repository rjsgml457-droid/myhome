import { useState } from 'react'
import { errorText, sendJson } from '../../lib/api'
import { dateText } from '../../lib/dates'
import { useFeed } from '../../lib/useFeed'
import { useSubmit } from '../../lib/useSubmit'
import AuthorFields from './AuthorFields'
import DeleteForm from './DeleteForm'
import ReportForm from './ReportForm'

export default function Comments({ review, onCount }) {
  const url = `/api/reviews/${review.id}/comments`
  const feed = useFeed(url, 'after_id')
  const [open, setOpen] = useState(null) // { id, mode: 'delete' | 'report' }
  const [body, setBody] = useState('')
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')

  const { sending, error, onSubmit } = useSubmit(async () => {
    feed.put(await sendJson('POST', url, { nickname, password, body }))
    onCount(1)
    setBody('')
    setPassword('')
  })

  function drop(id) {
    feed.remove(id)
    onCount(-1)
    setOpen(null)
  }

  async function remove(id, pw) {
    await sendJson('POST', `/api/comments/${id}/delete`, { password: pw })
    drop(id)
  }

  return (
    <div className="comments">
      {feed.items.length > 0 && (
        <ul className="comment-list">
          {feed.items.map((comment) => (
            <li key={comment.id}>
              <div className="review-head">
                <strong>{comment.nickname}</strong>
                <time dateTime={comment.created_at}>{dateText(comment.created_at)}</time>
                <button type="button" className="btn-text" onClick={() => setOpen({ id: comment.id, mode: 'delete' })}>
                  삭제<span className="sr">: {comment.nickname}의 댓글</span>
                </button>
                <button
                  type="button"
                  className="btn-text btn-quiet"
                  onClick={() => setOpen({ id: comment.id, mode: 'report' })}
                >
                  신고<span className="sr">: {comment.nickname}의 댓글</span>
                </button>
              </div>
              <p className="review-body">{comment.body}</p>
              {open?.id === comment.id && open.mode === 'delete' && (
                <DeleteForm
                  message="지운 댓글은 되돌릴 수 없어요."
                  onDelete={(pw) => remove(comment.id, pw)}
                  onCancel={() => setOpen(null)}
                />
              )}
              {open?.id === comment.id && open.mode === 'report' && (
                <ReportForm
                  url={`/api/comments/${comment.id}`}
                  onHidden={() => drop(comment.id)}
                  onClose={() => setOpen(null)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {feed.error && (
        <p className="review-error" role="alert">
          {errorText(feed.error)}
        </p>
      )}
      {(feed.hasMore || feed.error) && (
        <button type="button" className="btn-text" onClick={feed.loadMore} disabled={feed.loading}>
          {feed.loading ? '불러오는 중…' : feed.error ? '다시 시도' : '댓글 더 보기'}
        </button>
      )}

      <form className="review-form" onSubmit={onSubmit}>
        <label className="review-label">
          댓글 쓰기
          <textarea
            className="review-input"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            maxLength={300}
            required
          />
        </label>
        <AuthorFields
          nickname={nickname}
          password={password}
          onNickname={setNickname}
          onPassword={setPassword}
        />
        {error && (
          <p className="review-error" role="alert">
            {error}
          </p>
        )}
        <div className="review-actions">
          <button type="submit" className="btn-primary" disabled={sending || !body.trim()}>
            댓글 남기기
          </button>
        </div>
      </form>
    </div>
  )
}
