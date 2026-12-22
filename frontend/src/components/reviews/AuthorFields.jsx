import PasswordField from './PasswordField'

export default function AuthorFields({ nickname, password, onNickname, onPassword }) {
  return (
    <>
      <div className="author-fields">
        <label className="review-label">
          닉네임
          <input
            className="review-input"
            value={nickname}
            onChange={(e) => onNickname(e.target.value)}
            maxLength={20}
            placeholder="익명"
            autoComplete="off"
          />
        </label>
        <PasswordField value={password} onChange={onPassword} />
      </div>
      <p className="review-hint">비밀번호는 4자 이상이에요. 나중에 고치거나 지울 때 필요하고, 잊으면 찾을 수 없어요.</p>
    </>
  )
}
