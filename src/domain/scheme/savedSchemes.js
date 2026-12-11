// The list of schemes saved in the swatch book. Pure functions over an array of saved schemes
// (each { id, name, savedAt, sections, ...snapshot }; see snapshot in session.js).

export const newSchemeId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

// A name not already used by a saved scheme: "Living room – Hague Blue", then "… 2", "… 3".
export function uniqueSchemeName(base, schemes) {
  const names = new Set(schemes.map(s => s.name))
  if (!names.has(base)) return base
  let n = 2
  while (names.has(`${base} ${n}`)) n++
  return `${base} ${n}`
}

// Move the item at one index to another. Out-of-range moves change nothing.
export function moveItem(list, from, to) {
  if (to < 0 || to >= list.length || from === to) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export const moveSchemeOnto = (schemes, id, targetId) =>
  moveItem(schemes, schemes.findIndex(s => s.id === id), schemes.findIndex(s => s.id === targetId))

// Rename a scheme. A blank name changes nothing.
export const renameScheme = (schemes, id, name) =>
  name.trim() ? schemes.map(s => s.id === id ? { ...s, name: name.trim() } : s) : schemes

// A copy of a scheme with a new id and an unused name, e.g. "Kitchen copy".
export const copyOf = (scheme, schemes, now = new Date()) =>
  ({ ...scheme, id: newSchemeId(), name: uniqueSchemeName(`${scheme.name} copy`, schemes), savedAt: now.toISOString() })

// Put a scheme just after another (used for copies).
export function insertAfter(schemes, afterId, scheme) {
  const next = [...schemes]
  next.splice(schemes.findIndex(s => s.id === afterId) + 1, 0, scheme)
  return next
}

// Put a deleted scheme back where it was, unless it's already there.
export function restoreScheme(schemes, scheme, index) {
  if (schemes.some(s => s.id === scheme.id)) return schemes
  const next = [...schemes]
  next.splice(index, 0, scheme)
  return next
}
