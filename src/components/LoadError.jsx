import EmptyState from './EmptyState'

export default function LoadError({ error, onRetry }) {
  return (
    <EmptyState
      title="정보를 불러오지 못했어요"
      body={error.code ? error.message : '서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.'}
      actionLabel="다시 시도"
      onAction={onRetry}
    />
  )
}
