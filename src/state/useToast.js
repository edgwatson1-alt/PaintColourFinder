import { useEffect, useState } from 'react'

// A short confirmation with an optional Undo and one optional action. It closes itself after 6 seconds.
export function useToast() {
  const [toast, setToast] = useState(null) // { message, undo?, action?: { label, run }, at }
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(timer)
  }, [toast])
  const notify = (message, undo, action) => setToast({ message, undo, action, at: Date.now() })
  const dismiss = () => setToast(null)
  return { toast, notify, dismiss }
}
