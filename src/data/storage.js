// Safe wrappers around localStorage. Private browsing, a full quota or blocked
// storage make reads and writes throw; the app should carry on without saving.

export function readText(key, fallback = '') {
  try { return localStorage.getItem(key) ?? fallback } catch { return fallback }
}

export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (raw == null) return fallback
    return JSON.parse(raw) ?? fallback
  } catch { return fallback }
}

export function writeText(key, value) {
  try { localStorage.setItem(key, value); return true } catch { return false }
}

export const writeJSON = (key, value) => writeText(key, JSON.stringify(value))

export function removeKeys(keys) {
  for (const key of keys) { try { localStorage.removeItem(key) } catch { /* storage blocked: nothing to remove */ } }
}

// Deletes everything this app has saved in the browser (every key starting "pc-").
export function removeAllAppData() {
  try {
    const keys = []
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith('pc-')) keys.push(k) }
    removeKeys(keys)
    return true
  } catch { return false }
}

// Every key the app saves under, in one place. All start "pc-" so Reset all data can find them.
export const KEYS = {
  main: 'pc-main', orientation: 'pc-orientation', roomType: 'pc-roomtype', keeping: 'pc-keeping', kept: 'pc-kept',
  removedRoles: 'pc-removed', activeScheme: 'pc-active-scheme', tileOrder: 'pc-order',
  brandFilter: 'pc-brands', myBrands: 'pc-my-brands', seenBrands: 'pc-seen-brands',
  swatchBook: 'pc-swatchbook', savedSchemes: 'pc-saved',
  colourView: 'pc-view', primer: 'pc-primer', installAsked: 'pc-install-asked', tip: (id) => `pc-tip-${id}`,
}

// Keys from features that have been removed: recently viewed, the remembered compare tray,
// pasted Instagram links, and the old saved-colours list (now in the swatch book).
export const RETIRED_KEYS = ['pc-recent', 'pc-compare', 'pc-insta', 'pc-favourites']
export const OLD_FAVOURITES_KEY = 'pc-favourites'
