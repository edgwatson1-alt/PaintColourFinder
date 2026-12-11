// Ids and names for schemes saved in the swatch book.
export const newSchemeId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

// A name not already used by a saved scheme: "Living room – Hague Blue", then "… 2", "… 3".
export function uniqueSchemeName(base, schemes) {
  const names = new Set(schemes.map(s => s.name))
  if (!names.has(base)) return base
  let n = 2
  while (names.has(`${base} ${n}`)) n++
  return `${base} ${n}`
}
