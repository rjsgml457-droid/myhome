import { useCallback, useMemo, useState } from 'react'
import { FavoritesContext } from './favoritesContext'
import { tours } from './tour'

const KEY = 'myhome-favs-v2'

function load() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? 'null')
    if (!Array.isArray(saved)) return []
    // 데이터에 없는 id는 무시한다.
    return saved.filter((id) => tours.some((t) => t.contentid === id))
  } catch {
    return []
  }
}

export function FavoritesProvider({ children }) {
  const [favs, setFavs] = useState(load)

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
