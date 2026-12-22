import { useEffect, useRef, useState } from 'react'

export class ApiError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

const OFFLINE = '서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.'

// 서버가 준 문장이 있으면 그대로, 없으면 연결 안내를 보여 준다.
export const errorText = (error) => (error.code ? error.message : OFFLINE)

async function request(url, options) {
  const res = await fetch(url, options)
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new ApiError(data?.code, data?.message ?? OFFLINE)
  return data
}

export const getJson = (url, signal) => request(url, { signal })

export const sendJson = (method, url, body) =>
  request(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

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
