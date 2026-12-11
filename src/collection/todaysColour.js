// "Today's colour": one paint a day, the same for everyone on the same date,
// like the featured card on the stand by a paint shop door.
export function todaysColour(paints, date = new Date()) {
  if (!paints.length) return null
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
  let h = 2166136261 // FNV-1a hash of the date, so neighbouring days land far apart in the list
  for (const ch of key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0 }
  return paints[h % paints.length]
}
