import { useEffect, useState } from 'react'

// The things that open over the page: the colour inspector, the colour picker and a full-screen colour.
// Escape closes the top one.
export function useOverlays() {
  const [inspector, setInspector] = useState(null) // a paint
  const [picker, setPicker] = useState(null) // { title, onPick, excludeIds, currentId?, extra? }
  const [fullScreen, setFullScreen] = useState(null) // a paint
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (picker) setPicker(null)
      else if (fullScreen) setFullScreen(null)
      else if (inspector) setInspector(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [picker, fullScreen, inspector])
  return { inspector, setInspector, picker, setPicker, fullScreen, setFullScreen }
}
