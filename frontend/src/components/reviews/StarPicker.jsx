import { useId } from 'react'

export default function StarPicker({ value, onChange }) {
  const name = useId()
  return (
    <fieldset className="star-picker">
      <legend className="review-label">별점</legend>
      <div className="star-options">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={n <= value ? 'star-option is-on' : 'star-option'}>
            <input
              type="radio"
              className="sr"
              name={name}
              value={n}
              checked={n === value}
              onChange={() => onChange(n)}
              required
            />
            <span aria-hidden="true">★</span>
            <span className="sr">{n}점</span>
          </label>
        ))}
        <span className="star-value" aria-hidden="true">
          {value ? `${value}점` : '별을 눌러 주세요'}
        </span>
      </div>
    </fieldset>
  )
}
