import { useEffect } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// For modal dialogs: move focus inside when opened, keep Tab inside, and return
// focus to whatever opened it when it closes.
export function useDialogFocus(ref, open) {
  useEffect(() => {
    if (!open) return
    const dialog = ref.current
    if (!dialog) return
    const opener = document.activeElement
    if (!dialog.contains(document.activeElement)) {
      const first = dialog.querySelector(FOCUSABLE)
      ;(first || dialog).focus()
    }
    const onKey = (e) => {
      if (e.key !== 'Tab') return
      const items = [...dialog.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null || el === document.activeElement)
      if (!items.length) { e.preventDefault(); return }
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [ref, open])
}
