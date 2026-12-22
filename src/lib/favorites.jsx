import { useCallback, useEffect, useMemo, useState } from 'react'
import { FavoritesContext } from './favoritesContext'
import { fetchToursByIds } from './tour'

const KEY = 'myhome-favs-v2'

function load() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? 'null')
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

export function FavoritesProvider({ children }) {
  const [favs, setFavs] = useState(load)

  // 서버에 없는 id는 무시한다. 서버에 연결하지 못하면 그대로 둔다.
  useEffect(() => {
    const saved = load()
    if (saved.length === 0) return
    const controller = new AbortController()
    fetchToursByIds(saved, controller.signal).then(
      (tours) => {
        const known = new Set(tours.map((t) => t.contentid))
        const missing = new Set(saved.filter((id) => !known.has(id)))
        if (missing.size > 0) setFavs((prev) => prev.filter((id) => !missing.has(id)))
      },
      () => {},
    )
    return () => controller.abort()
  }, [])

  const toggle = useCallback((id) => {
    setFavs((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        // 저장이 막혀 있어도 화면은 계속 동작한다.
      }
      return next
    })
  }, [])

  const value = useMemo(() => ({ favs, toggle }), [favs, toggle])
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}
