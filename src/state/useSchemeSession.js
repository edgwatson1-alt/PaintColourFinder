import { useEffect, useMemo, useState } from 'react'
import { loadSession, saveSession } from '../data/sessionStore.js'
import { CATALOGUE, PAINTS_BY_ID } from '../domain/paints/catalogue.js'
import { buildScheme } from '../domain/colour/scheme.js'
import { activeKept, activeReworkStep, pinnedColours, unlockedRoles } from '../domain/scheme/session.js'

// The scheme being worked on: the session (main colour, room answers, edits) and the scheme built from it.
// Change the session with update(fn), where fn is one of the pure functions in domain/scheme/session.js.
export function useSchemeSession(brands) {
  const [session, setSession] = useState(loadSession)
  useEffect(() => { saveSession(session) }, [session])
  const update = (change, ...args) => setSession(s => change(s, ...args))

  const main = PAINTS_BY_ID.get(session.mainId)
  const scheme = useMemo(() => {
    if (!main) return null
    const s = session
    const kept = activeKept(s)
    // Examples in "same brand" mode stay within the main colour's brand.
    const scope = s.example && s.exampleSameBrand ? CATALOGUE.filter(p => p.brand === main.brand) : brands.browsedPaints
    const pool = scope.some(p => p.id !== main.id) ? scope : brands.shopPaints.length > 1 ? brands.shopPaints : CATALOGUE
    const step = activeReworkStep(s)
    const built = buildScheme({ main, pool, kept, pins: pinnedColours(s), unlocked: unlockedRoles(s), roomType: s.roomType, orientation: s.orientation, reworkStep: step })
    return { ...built.roles, why: built.why, method: built.method, anchors: built.anchors, reworked: step > 0 }
  }, [main, session, brands.browsedPaints, brands.shopPaints])

  return { session, update, main, scheme }
}
