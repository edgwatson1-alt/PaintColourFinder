// "Today's colour": one paint a day, the same for everyone on the same date,
// like the featured card on the stand by a paint shop door.
const NEUTRAL_FAMILIES = ['white', 'neutral', 'grey']
const MIN_CHROMA = 20
const chroma = (p) => Math.hypot(p.lab[1], p.lab[2])

// One colour per calendar day, the same for everyone with the same brands (no randomness).
// Never a neutral, and stronger colours are more likely: each paint's chance grows with
// how saturated it is (chroma above 15, to the power 1.5).
export function todaysColour(paints, date = new Date()) {
  if (!paints.length) return null
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
  let h = 2166136261 // FNV-1a hash of the date, so neighbouring days land far apart
  for (const ch of key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0 }
  // Final mix (MurmurHash3 fmix32) so every bit depends on the whole date.
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16
  let pool = paints.filter(p => p.lab && !NEUTRAL_FAMILIES.includes(p.family) && chroma(p) >= MIN_CHROMA)
  if (!pool.length) pool = [...paints].sort((a, b) => chroma(b) - chroma(a)).slice(0, 10)
  pool = [...pool].sort((a, b) => String(a.id).localeCompare(String(b.id)))
  const weights = pool.map(p => Math.max(1, chroma(p) - 15) ** 1.5)
  const total = weights.reduce((t, w) => t + w, 0)
  let at = (h / 4294967296) * total
  for (let i = 0; i < pool.length; i++) { at -= weights[i]; if (at < 0) return pool[i] }
  return pool[pool.length - 1]
}
