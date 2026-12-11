import { useEffect, useState } from 'react'

export function useMediaQuery(q) {
  const query = () => typeof window.matchMedia === 'function' && window.matchMedia(q).matches
  const [matches, setMatches] = useState(query)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia(q)
    const onChange = () => setMatches(mq.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [q])
  return matches
}

// Phones and small tablets: touch screens up to 900px wide.
export const useIsMobile = () => useMediaQuery('(pointer: coarse) and (max-width: 900px)')
