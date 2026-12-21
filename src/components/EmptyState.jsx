export default function EmptyState({ title, body, actionLabel, onAction }) {
  return (
    <div className="empty">
      <h2 className="disp">{title}</h2>
      <p>{body}</p>
      {actionLabel && (
        <button type="button" className="btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
