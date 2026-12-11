import { useEffect, useState } from 'react'

// Drag an item onto another to move it there. Items carry an attribute naming them, e.g. data-role="accent".
// While dragging, onOver(draggedKey, overKey) is called whenever the pointer is over a different item.
export function useDragOver(attribute, onOver) {
  const [dragging, setDragging] = useState(null) // the key being dragged
  useEffect(() => {
    if (!dragging) return
    const onMove = (e) => {
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(`[${attribute}]`)?.getAttribute(attribute)
      if (over && over !== dragging) onOver(dragging, over)
    }
    const onUp = () => setDragging(null)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp) }
  }, [dragging, attribute, onOver])
  return { dragging, startDrag: setDragging }
}
