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
