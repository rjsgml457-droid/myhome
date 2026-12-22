export default function PasswordField({ value, onChange, autoFocus }) {
  return (
    <label className="review-label">
      글 비밀번호
      <input
        className="review-input"
        type="password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        minLength={4}
        maxLength={64}
        autoComplete="new-password"
        autoFocus={autoFocus}
        required
      />
    </label>
  )
}
