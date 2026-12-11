import { useEffect, useRef, useState } from 'react'

// Any card can be dragged: with a mouse once it moves a few pixels, with a finger after a short hold
// (so a quick swipe still scrolls the page). Taps still open the card.
// While dragging, onOver(draggedId, overId) is called whenever the pointer is over another card
// (cards carry data-card="<id>"), and onOverPile(draggedId, pileId) when it's over a pile but not a card
// (piles carry data-pile="<id>", or data-pile="" for the loose cards). enabled: false while cards are being chosen for a layout.
// Presses on anything marked data-no-drag (the card's buttons) never start a drag.
export function usePressToDrag(onOver, onOverPile, enabled) {
  const [dragging, setDragging] = useState(null) // the card id being dragged
  const press = useRef(null) // a press on a card that may turn into a drag: { id, x, y, touch, timer }
  const justDragged = useRef(false)

  useEffect(() => {
    if (!dragging) return
    const onMove = (e) => {
      const under = document.elementFromPoint(e.clientX, e.clientY)
      const card = under?.closest?.('[data-card]')
      if (card) { if (card.dataset.card !== dragging) onOver(dragging, card.dataset.card); return }
      const pile = under?.closest?.('[data-pile]')
      if (pile) onOverPile(dragging, pile.dataset.pile || null)
    }
    // The click that ends a drag mustn't also open the card.
    const onUp = () => { setDragging(null); justDragged.current = true; setTimeout(() => { justDragged.current = false }, 0) }
    // While a card is being dragged with a finger, the page must not scroll.
    const noScroll = (e) => e.preventDefault()
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('touchmove', noScroll, { passive: false })
    return () => {
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('touchmove', noScroll)
    }
  }, [dragging, onOver, onOverPile])

  const startPress = (e, id) => {
    if (!enabled || e.button > 0 || e.target.closest('[data-no-drag]')) return
    const p = { id, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' }
    if (p.touch) p.timer = setTimeout(() => { if (press.current === p) { press.current = null; navigator.vibrate?.(15); setDragging(id) } }, 350)
    press.current = p
  }
  const movePress = (e) => {
    const p = press.current
    if (!p) return
    const far = Math.hypot(e.clientX - p.x, e.clientY - p.y) > (p.touch ? 10 : 6)
    if (!far) return
    clearTimeout(p.timer); press.current = null
    // A finger that moves before the hold is scrolling, not dragging.
    if (!p.touch) setDragging(p.id)
  }
  const endPress = () => { if (press.current) { clearTimeout(press.current.timer); press.current = null } }

  return {
    dragging,
    startDrag: setDragging, // from the drag handle: starts at once
    // Spread onto each card.
    cardHandlers: (id) => ({
      onPointerDown: e => startPress(e, id), onPointerMove: movePress, onPointerUp: endPress, onPointerCancel: endPress,
      onClickCapture: e => { if (justDragged.current) { e.preventDefault(); e.stopPropagation() } },
      onContextMenu: e => { if (dragging || press.current) e.preventDefault() },
    }),
  }
}
