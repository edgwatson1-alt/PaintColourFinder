import { useEffect, useRef, useState } from 'react'
import { KEYS, readText, writeText } from '../data/storage.js'
import { ASK_AFTER_SECONDS, IDLE_AFTER_MS } from '../domain/install.js'

const ACTIVITY = ['pointerdown', 'keydown', 'scroll', 'touchstart']
const isInstalled = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

// After three minutes of use, ask once whether to install the site as an app.
// Time only counts while the page is on screen and someone has touched it in the last minute.
// Returns { show, canInstall, install(), dismiss() }.
export function useInstallNudge() {
  const [show, setShow] = useState(false)
  const [installEvent, setInstallEvent] = useState(null)
  const lastActive = useRef(0)

  // Chrome and Edge offer their own install prompt; keep it for our button.
  useEffect(() => {
    const keep = (e) => { e.preventDefault(); setInstallEvent(e) }
    window.addEventListener('beforeinstallprompt', keep)
    return () => window.removeEventListener('beforeinstallprompt', keep)
  }, [])

  useEffect(() => {
    if (readText(KEYS.installAsked) || isInstalled()) return
    const active = () => { lastActive.current = Date.now() }
    active()
    ACTIVITY.forEach(type => window.addEventListener(type, active, { passive: true }))
    let seconds = 0
    const timer = setInterval(() => {
      const onScreen = document.visibilityState !== 'hidden'
      if (onScreen && Date.now() - lastActive.current < IDLE_AFTER_MS) seconds++
      if (seconds < ASK_AFTER_SECONDS) return
      clearInterval(timer)
      writeText(KEYS.installAsked, 'asked') // only ever ask once
      setShow(true)
    }, 1000)
    return () => {
      clearInterval(timer)
      ACTIVITY.forEach(type => window.removeEventListener(type, active))
    }
  }, [])

  const install = async () => {
    setShow(false)
    installEvent?.prompt()
    setInstallEvent(null)
  }
  return { show, canInstall: !!installEvent, install, dismiss: () => setShow(false) }
}
