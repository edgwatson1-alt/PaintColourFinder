import { useEffect, useState } from 'react'
import { readJSON, readText, writeJSON, writeText } from '../data/storage.js'

// useState that is read from, and saved to, this browser's storage.
// Text values are stored as they are; anything else (arrays, objects) as JSON.
export function usePersistentState(key, fallback, { json = typeof fallback !== 'string' } = {}) {
  const [value, setValue] = useState(() => json ? readJSON(key, fallback) : readText(key, fallback))
  useEffect(() => { if (json) writeJSON(key, value); else writeText(key, value) }, [key, value, json])
  return [value, setValue]
}
