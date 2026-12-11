import { useState } from 'react'
import { KEYS, readText, writeText } from '../data/storage.js'

// First-use tips. Each shows once, one at a time per page, until the user taps "Hide tip".
const TIP_IDS = ['filters', 'take', 'fan', 'swap', 'lock', 'rework', 'layout']

export function useTips() {
  const [seen, setSeen] = useState(() => new Set(TIP_IDS.filter(id => readText(KEYS.tip(id)) === 'seen')))
  return {
    isSeen: (id) => seen.has(id),
    // The first of these tips not yet seen, or undefined.
    first: (ids) => ids.find(id => !seen.has(id)),
    done: (id) => { setSeen(old => new Set(old).add(id)); writeText(KEYS.tip(id), 'seen') },
  }
}
