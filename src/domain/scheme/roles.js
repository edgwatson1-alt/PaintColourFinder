// The sections of a room scheme and the order they're shown in. Pure functions, no React.

// bar: the label on the scheme card. Optional sections can be removed; kitchenOnly ones only show in kitchens.
export const SCHEME_ROLES = [
  { key: 'main', bar: 'Walls 60%', table: 'Main' },
  { key: 'secondary', bar: 'Other walls 30%', table: 'Secondary' },
  { key: 'accent', bar: 'Accent 10%', table: 'Accent' },
  { key: 'trim', bar: 'Woodwork', table: 'Trim' },
  { key: 'floor', bar: 'Floor', table: 'Flooring', optional: true },
  { key: 'textile', bar: 'Fabrics', table: 'Soft furnishings', optional: true },
  { key: 'window', bar: 'Windows', table: 'Window frames', optional: true },
  { key: 'cabinets', bar: 'Cabinets', table: 'Kitchen cabinets', optional: true, kitchenOnly: true },
]

// The roles to show, in the user's order. Roles the user hasn't placed keep their usual order, after the placed ones.
export function visibleRoles(scheme, { removedRoles, roomType, tileOrder }) {
  const shown = SCHEME_ROLES.filter(r => scheme?.[r.key] && !removedRoles.includes(r.key) && (!r.kitchenOnly || roomType === 'Kitchen'))
  const rank = (r, i) => { const pos = tileOrder.indexOf(r.key); return pos < 0 ? 100 + i : pos }
  return shown.map((r, i) => ({ r, rank: rank(r, i) })).sort((a, b) => a.rank - b.rank).map(x => x.r)
}

// Move one key onto another's place in a list of keys. Moving down lands after the target, moving up before it.
export function moveKeyTo(keys, key, targetKey) {
  const from = keys.indexOf(key), to = keys.indexOf(targetKey)
  if (from < 0 || to < 0) return keys
  const order = keys.filter(k => k !== key)
  const at = order.indexOf(targetKey)
  order.splice(from < to ? at + 1 : at, 0, key)
  return order
}

// Move a key one place along (delta -1 or 1). Returns the target key, or null at either end.
export function neighbourKey(keys, key, delta) {
  const j = keys.indexOf(key) + delta
  return keys.includes(key) && j >= 0 && j < keys.length ? keys[j] : null
}

// Paint ids already used in the scheme, apart from one role (so a swap can't pick a duplicate).
export const usedPaintIds = (scheme, roles, exceptKey) =>
  roles.filter(r => r.key !== exceptKey && scheme[r.key].id).map(r => scheme[r.key].id)

// Can the user remove this card from the scheme? Never the main walls; other cards once unlocked; optional ones always.
export const canRemove = (role, why) => role.key !== 'main' && (role.optional || !why.locked)
