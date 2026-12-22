import { useCallback, useEffect, useState } from 'react'
import { getJson } from './api'

// 이어 받는 목록(후기, 댓글). cursorParam은 다음 쪽을 부를 때 마지막 id를 담는 이름이다.
export function useFeed(url, cursorParam, { newestFirst = false } = {}) {
  const [state, setState] = useState({ items: [], cursor: null, hasMore: true })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // 내가 방금 쓴 글이 다음 쪽에 또 나올 수 있어 id로 합친다.
  const merge = useCallback(
    (items, added) => {
      const byId = new Map([...items, ...added].map((item) => [item.id, item]))
      return [...byId.values()].sort((a, b) => (newestFirst ? b.id - a.id : a.id - b.id))
    },
    [newestFirst],
  )

  const fetchPage = useCallback(
    (cursor, signal) =>
      getJson(cursor ? `${url}?${cursorParam}=${cursor}` : url, signal).then(
        (page) => {
          if (signal?.aborted) return
          setState((s) => ({
            items: merge(s.items, page.items),
            cursor: page.items.at(-1)?.id ?? s.cursor,
            hasMore: page.has_more,
          }))
          setError(null)
          setLoading(false)
        },
        (e) => {
          if (signal?.aborted) return
          setError(e)
          setLoading(false)
        },
      ),
    [url, cursorParam, merge],
  )

  useEffect(() => {
    const controller = new AbortController()
    fetchPage(null, controller.signal)
    return () => controller.abort()
  }, [fetchPage])

  return {
    ...state,
    loading,
    error,
    loadMore: () => {
      setLoading(true)
      fetchPage(state.cursor)
    },
    put: (item) => setState((s) => ({ ...s, items: merge(s.items, [item]) })),
    remove: (id) => setState((s) => ({ ...s, items: s.items.filter((item) => item.id !== id) })),
  }
}
