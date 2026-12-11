import { useEffect, useRef, useState } from 'react'

// Mood board: when a card's colour changes, the old colour slides off and the new one drops in.
// colours: role key -> hex. Returns role key -> old hex, for the 0.7s the animation plays.
export function useChangedColours(colours) {
  const last = useRef({})
  const [changed, setChanged] = useState({})
  const signature = Object.entries(colours).map(([k, hex]) => `${k}:${hex}`).join('|')
  useEffect(() => {
    const now = Object.fromEntries(signature ? signature.split('|').map(x => x.split(':')) : [])
    const old = last.current
    last.current = now
    const moved = Object.fromEntries(Object.keys(now).filter(k => old[k] && now[k] && old[k] !== now[k]).map(k => [k, old[k]]))
    if (!Object.keys(moved).length) return
    setChanged(moved)
    const t = setTimeout(() => setChanged({}), 700)
    return () => clearTimeout(t)
  }, [signature])
  return changed
}
