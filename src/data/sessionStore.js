import { KEYS, readJSON, readText, writeJSON, writeText } from './storage.js'
import { emptySession } from '../domain/scheme/session.js'

// Which parts of the scheme session survive a reload. Swaps, reworks and examples are for this visit only.

export function loadSession() {
  return {
    ...emptySession(),
    mainId: readText(KEYS.main),
    orientation: readText(KEYS.orientation),
    roomType: readText(KEYS.roomType),
    hasKeeping: readText(KEYS.keeping), // '', 'yes' or 'no'
    kept: readJSON(KEYS.kept, []),
    removedRoles: readJSON(KEYS.removedRoles, []),
    activeSchemeId: readText(KEYS.activeScheme),
  }
}

export function saveSession(s) {
  writeText(KEYS.main, s.mainId)
  writeText(KEYS.orientation, s.orientation)
  writeText(KEYS.roomType, s.roomType)
  writeText(KEYS.keeping, s.hasKeeping)
  writeJSON(KEYS.kept, s.kept)
  writeJSON(KEYS.removedRoles, s.removedRoles)
  writeText(KEYS.activeScheme, s.activeSchemeId)
}
