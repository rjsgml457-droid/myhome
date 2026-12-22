import { errorText } from '../lib/api'
import EmptyState from './EmptyState'

export default function LoadError({ error, onRetry }) {
  return (
    <EmptyState
      title="정보를 불러오지 못했어요"
      body={errorText(error)}
      actionLabel="다시 시도"
      onAction={onRetry}
    />
  )
}
