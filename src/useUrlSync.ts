import { useEffect } from 'react'
import { metaFor } from './routes.ts'
import { currentPath, useOS } from './store.ts'

/** Keeps the address bar and <title> in sync with the scene and front window, and handles back/forward. */
export function useUrlSync() {
  useEffect(() => {
    document.title = metaFor(window.location.pathname).title
    const unsubscribe = useOS.subscribe((s, prev) => {
      const path = currentPath(s)
      if (path === currentPath(prev) || path === window.location.pathname) return
      if (s.nav === 'push') window.history.pushState(null, '', path)
      else window.history.replaceState(null, '', path)
      document.title = metaFor(path).title
    })
    const onPop = () => {
      useOS.getState().showPath(window.location.pathname)
      document.title = metaFor(window.location.pathname).title
    }
    window.addEventListener('popstate', onPop)
    return () => {
      unsubscribe()
      window.removeEventListener('popstate', onPop)
    }
  }, [])
}
