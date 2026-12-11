import { useEffect, useState } from 'react'

// The page is the part of the address after #, e.g. #scheme. The colour page is the default.
const currentRoute = () => location.hash.slice(1) || 'colour'

export function useHashRoute() {
  const [route, setRoute] = useState(currentRoute)
  useEffect(() => {
    const onHash = () => setRoute(currentRoute())
    window.addEventListener('hashchange', onHash)
    window.addEventListener('popstate', onHash)
    return () => { window.removeEventListener('hashchange', onHash); window.removeEventListener('popstate', onHash) }
  }, [])
  const navigate = (next) => {
    if (location.hash !== `#${next}`) location.hash = next
    setRoute(next)
    window.scrollTo(0, 0)
  }
  return { route, navigate }
}
