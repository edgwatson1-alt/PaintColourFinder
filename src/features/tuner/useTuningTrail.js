import { useState } from 'react'
import { linkMove } from '../../domain/colour/tuner.js'

// Where you've been in the tuner, like a browser's history: Back and Next walk it,
// a new move drops anything ahead. links remember each move both ways (see domain/colour/tuner.js).
export function useTuningTrail(start) {
  const [trail, setTrail] = useState({ paints: [start], at: 0, links: new Map() })
  const current = trail.paints[trail.at]
  const go = (at) => setTrail(t => ({ ...t, at }))
  return {
    current,
    paints: trail.paints,
    at: trail.at,
    links: trail.links,
    move: (to, axis, dir) => setTrail(t => ({
      paints: [...t.paints.slice(0, t.at + 1), to],
      at: t.at + 1,
      links: linkMove(t.links, t.paints[t.at], to, axis, dir),
    })),
    back: () => go(Math.max(0, trail.at - 1)),
    next: () => go(Math.min(trail.paints.length - 1, trail.at + 1)),
    jump: go,
  }
}
