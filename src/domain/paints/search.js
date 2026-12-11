// Searching and sorting the paint list. Pure functions, no React.

// Colour families in the order a paint shop would show them.
export const FAMILY_ORDER = ['white', 'neutral', 'grey', 'blue', 'green', 'yellow', 'red', 'pink', 'purple', 'dark']
export const FAMILY_FILTERS = ['all', ...FAMILY_ORDER]
export const familyLabel = (f) => f === 'all' ? 'All' : f[0].toUpperCase() + f.slice(1)

export const SORTS = [
  ['family', 'By family, light to dark'],
  ['light', 'Light to dark'],
  ['dark', 'Dark to light'],
  ['brand', 'By brand'],
]

const lightness = (p) => p.lab[0]
const COMPARE = {
  // Families in the usual order, each running from light to dark like a colour strip.
  family: (a, b) => (FAMILY_ORDER.indexOf(a.family) - FAMILY_ORDER.indexOf(b.family)) || (lightness(b) - lightness(a)),
  light: (a, b) => lightness(b) - lightness(a),
  dark: (a, b) => lightness(a) - lightness(b),
  brand: (a, b) => a.brandName.localeCompare(b.brandName),
}

const compact = (s) => s.replace(/[^a-z0-9]/g, '')

// Does the paint match what was typed? Matches name, brand or code (ignoring spaces and
// punctuation, so "no30" finds "No. 30"), or a family or undertone word.
export function matchesQuery(paint, query) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const haystack = `${paint.name} ${paint.brandName} ${paint.code}`.toLowerCase()
  return haystack.includes(q)
    || compact(haystack).includes(compact(q))
    || paint.family.includes(q)
    || !!paint.undertone?.family?.includes(q)
}

export function searchPaints(paints, { query = '', family = 'all', sort = 'family' } = {}) {
  const list = paints.filter(p => matchesQuery(p, query) && (family === 'all' || p.family === family))
  return COMPARE[sort] ? list.sort(COMPARE[sort]) : list
}

// The colour picker's simpler filter: name, brand or code, and a family.
export function filterPicker(paints, { query = '', family = 'all' } = {}) {
  const term = query.trim().toLowerCase()
  return paints.filter(p => (family === 'all' || p.family === family) && (!term || `${p.name} ${p.brandName} ${p.code}`.toLowerCase().includes(term)))
}
