// The scheme the user is working on: their main colour, their room, and every change they've made
// (swaps, locks, reworks, removed cards). Each function takes the session and returns a new one,
// so the rules can be read and tested without React.

import { RELATIONSHIPS } from '../colour/engine.js'

// User swaps for scheme roles. They only apply to the main colour they were made on (mainId).
// unlocked: roles that start locked (main, kept items) but that the user has unlocked.
export const EMPTY_SWAPS = { mainId: '', unlocked: {}, secondary: null, accent: null, trim: null, floor: null, textile: null, window: null, cabinets: null }

export const EXAMPLE_MAIN_ID = 'farrow-ball-hague-blue'

export const emptySession = () => ({
  mainId: '',
  // Room answers.
  roomType: '', orientation: '', lightUnsure: false, hasKeeping: '', kept: [],
  // Edits to the suggested scheme.
  swaps: EMPTY_SWAPS, removedRoles: [],
  reworkFor: '', reworkStep: 0, // which colour-wheel method a rework is on, for which main colour
  // Example schemes, and the saved scheme being edited (so Save becomes "Update saved scheme").
  example: false, exampleSameBrand: true, activeSchemeId: '',
})

// --- Reading the session ---

// The swaps that apply to the current main colour (swaps made on another colour are ignored).
export const currentSwaps = (s) => s.swaps.mainId === s.mainId ? s.swaps : { ...EMPTY_SWAPS, mainId: s.mainId }

// Colours pinned by the user: role -> paint.
export function pinnedColours(s) {
  if (s.swaps.mainId !== s.mainId) return {}
  return Object.fromEntries(Object.entries(s.swaps).filter(([k, v]) => k !== 'mainId' && k !== 'unlocked' && v))
}

export const unlockedRoles = (s) => s.swaps.mainId === s.mainId ? s.swaps.unlocked || {} : {}

export const activeReworkStep = (s) => s.reworkFor === s.mainId ? s.reworkStep : 0

export const activeKept = (s) => s.hasKeeping === 'yes' ? s.kept : []

// --- The room ---

// Record answers about the room (roomType, orientation, lightUnsure, hasKeeping) or example settings.
export const answerRoom = (s, answers) => ({ ...s, ...answers })

export const addKept = (s, item) => ({ ...s, kept: [...s.kept, item] })
export const removeKept = (s, index) => ({ ...s, kept: s.kept.filter((_, i) => i !== index) })

// --- Choosing the main colour ---

// A newly chosen colour starts a new scheme.
export const chooseMain = (s, id) => ({ ...s, mainId: id, example: false, activeSchemeId: '' })

// Change the colour you like, keeping the rest of the scheme as it is.
export const changeMain = (s, id) => ({ ...s, mainId: id, example: false })

// Swap the main walls colour on the scheme: locked colours move across to the new main.
export const swapMain = (s, id) => ({ ...s, swaps: { ...currentSwaps(s), mainId: id }, mainId: id, example: false })

// --- Editing the scheme ---

export const pinRole = (s, role, paint) => ({ ...s, swaps: { ...currentSwaps(s), [role]: paint } })

// Every colour is either locked or unlocked. Your main colour and kept items start locked;
// unlocking them lets reworks change them. Anything else is locked by pinning the colour showing.
export function toggleLock(s, role, scheme) {
  const swaps = currentSwaps(s)
  if (scheme.why[role]?.startsLocked && !swaps[role]) {
    const unlocked = swaps.unlocked || {}
    return { ...s, swaps: { ...swaps, unlocked: { ...unlocked, [role]: !unlocked[role] } } }
  }
  return { ...s, swaps: { ...swaps, [role]: swaps[role] ? null : scheme[role] } }
}

// Each rework tries the next colour-wheel method on the unlocked colours.
export const rework = (s) => ({ ...s, reworkStep: activeReworkStep(s) + 1, reworkFor: s.mainId })
export const undoRework = (s) => ({ ...s, reworkFor: '', reworkStep: 0 })

export const removeRole = (s, role) => s.removedRoles.includes(role) ? s : { ...s, removedRoles: [...s.removedRoles, role] }
export const restoreRole = (s, role) => ({ ...s, removedRoles: s.removedRoles.filter(r => r !== role) })

// Lay out a scheme from swatch-book cards: the first is the main walls, the rest are locked into
// the next roles (layoutRoles lists the roles in order, starting with main).
export function layOut(s, paints, layoutRoles) {
  const [first, ...rest] = paints
  const roles = layoutRoles.slice(1, rest.length + 1)
  const pins = Object.fromEntries(roles.map((role, i) => [role, rest[i]]))
  return {
    ...undoRework(s), mainId: first.id, example: false, activeSchemeId: '',
    removedRoles: s.removedRoles.filter(r => !roles.includes(r)),
    swaps: { ...EMPTY_SWAPS, ...pins, mainId: first.id },
  }
}

// --- Examples ---

// Examples always start with the tetradic colour-wheel method ("Bold mix"); Rework then carries on round the wheel.
export const EXAMPLE_REWORK_STEP = RELATIONSHIPS.findIndex(r => r.key === 'tetradic') + 1
const tetradic = (mainId) => ({ reworkFor: mainId, reworkStep: EXAMPLE_REWORK_STEP })

export const startExample = (s) => ({
  ...s, ...tetradic(EXAMPLE_MAIN_ID),
  activeSchemeId: '', example: true, exampleSameBrand: true, mainId: EXAMPLE_MAIN_ID, orientation: 'N',
})

// Another example: a new main colour (if there is one to pick) and a new window direction, back on tetradic.
export const anotherExample = (s, paint, orientation) => {
  const mainId = paint ? paint.id : s.mainId
  return { ...s, ...tetradic(mainId), example: true, mainId, orientation }
}

// --- Saved schemes ---

// The saved scheme being edited ('' for none), so Save becomes "Update saved scheme".
export const setActiveScheme = (s, id) => ({ ...s, activeSchemeId: id })

// Everything needed to reopen a scheme, plus a colour snapshot for the swatch book preview.
export function snapshot(s, scheme, roles, now = new Date()) {
  return {
    mainId: s.mainId, orientation: s.orientation, kept: s.kept, hasKeeping: s.hasKeeping, removedRoles: s.removedRoles,
    example: s.example, exampleSameBrand: s.exampleSameBrand, roomType: s.roomType, reworkStep: activeReworkStep(s),
    swaps: s.swaps.mainId === s.mainId ? s.swaps : null,
    sections: roles.map(r => ({ role: r.bar, name: scheme[r.key].name, hex: scheme[r.key].hex })),
    savedAt: now.toISOString(),
  }
}

// Reopen a saved scheme. Older saves may lack newer fields, or have a reworked flag instead of a step.
export const openSaved = (s, saved) => ({
  ...s,
  mainId: saved.mainId,
  orientation: saved.orientation || '',
  kept: saved.kept || [],
  removedRoles: saved.removedRoles || [],
  swaps: saved.swaps || EMPTY_SWAPS,
  example: !!saved.example,
  exampleSameBrand: saved.exampleSameBrand ?? true,
  roomType: saved.roomType || '',
  hasKeeping: saved.hasKeeping ?? (saved.kept?.length ? 'yes' : ''),
  reworkFor: saved.reworkStep || saved.reworked ? saved.mainId : '',
  reworkStep: saved.reworkStep || (saved.reworked ? 1 : 0),
  activeSchemeId: saved.id,
})

export const defaultSchemeName = (s, scheme) => `${s.roomType || 'My room'} – ${scheme.main.name}`
