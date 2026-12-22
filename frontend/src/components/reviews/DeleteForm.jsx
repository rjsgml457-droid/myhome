import { useState } from 'react'
import { useSubmit } from '../../lib/useSubmit'
import PasswordField from './PasswordField'

export default function DeleteForm({ message, onDelete, onCancel }) {
  const [password, setPassword] = useState('')
  const { sending, error, onSubmit } = useSubmit(() => onDelete(password))

  return (
    <form className="review-form" onSubmit={onSubmit}>
      <p className="review-hint">{message}</p>
      <PasswordField value={password} onChange={setPassword} autoFocus />
      {error && (
        <p className="review-error" role="alert">
          {error}
        </p>
      )}
      <div className="review-actions">
        <button type="submit" className="btn-primary" disabled={sending}>
          삭제하기
        </button>
        <button type="button" className="btn-text" onClick={onCancel}>
          취소
        </button>
      </div>
    </form>
  )
}
