import { useEffect, useRef, useState } from 'react'

export class ApiError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

export async function getJson(url, signal) {
  const res = await fetch(url, { signal })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) {
    throw new ApiError(data?.code, data?.message ?? '서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.')
  }
  return data
}

// 한 번 받은 값을 기억해 두면, 뒤로 왔을 때 바로 그려져 보던 위치가 유지된다.
const cache = new Map()

// key가 바뀔 때마다 load를 부른다. 새 값이 올 때까지 data에는 앞의 값이 남는다.
export function useLoad(key, load) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState(() => ({ data: cache.get(key) }))
  const latestLoad = useRef(load)

  useEffect(() => {
    latestLoad.current = load
  })

  const id = `${attempt}:${key}`
  useEffect(() => {
    const controller = new AbortController()
    latestLoad.current(controller.signal).then(
      (data) => {
        if (controller.signal.aborted) return
        cache.set(key, data)
        setState({ id, data })
      },
      (error) => {
        if (!controller.signal.aborted) setState({ id, error })
      },
    )
    return () => controller.abort()
  }, [id, key])

  const loading = state.id !== id
  return {
    data: state.data,
    error: loading ? undefined : state.error,
    loading,
    retry: () => setAttempt((n) => n + 1),
  }
}
