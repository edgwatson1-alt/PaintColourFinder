// Installing the site as an app (a progressive web app).

// Three minutes of use before we ask.
export const ASK_AFTER_SECONDS = 180
// A minute with no touch, key or scroll counts as away, so the clock pauses.
export const IDLE_AFTER_MS = 60_000

// Which install steps suit this device: 'iphone' (Safari has no install button), 'android' or 'computer'.
export function installDevice(userAgent = '') {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'iphone'
  if (/Android/i.test(userAgent)) return 'android'
  return 'computer'
}

export const INSTALL_STEPS = {
  android: 'In Chrome, tap the three dots at the top right, then Add to Home screen (or Install app).',
  iphone: 'In Safari, tap the Share button at the bottom, scroll down and tap Add to Home Screen.',
  computer: 'In Chrome or Edge, click the install icon at the right of the address bar, or open the menu and choose Install.',
}
