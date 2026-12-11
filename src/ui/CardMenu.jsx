import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import styles from './CardMenu.module.css'

const EDGE = 8

// Nudges an open menu so the whole of it stays inside the window: sideways first, then above the button if
// there's no room below.
function keepOnScreen(list, button) {
  list.style.translate = ''
  const r = list.getBoundingClientRect()
  const vw = document.documentElement.clientWidth || window.innerWidth
  const vh = window.innerHeight
  let dx = 0
  if (r.right > vw - EDGE) dx = vw - EDGE - r.right
  if (r.left + dx < EDGE) dx = EDGE - r.left
  let dy = 0
  if (r.bottom > vh - EDGE) {
    const b = button.getBoundingClientRect()
    const above = b.top - 6 - r.height
    dy = above >= EDGE ? above - r.top : Math.max(EDGE - r.top, vh - EDGE - r.bottom)
  }
  if (dx || dy) list.style.translate = `${Math.round(dx)}px ${Math.round(dy)}px`
}

// A small "⋯" menu of actions for a card. Closes on Escape, on picking an item or on clicking elsewhere.
// items: [{ label, onSelect, disabled? }]
export function CardMenu({ label, items }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const buttonRef = useRef(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    ref.current?.querySelector('[role=menuitem]:not(:disabled)')?.focus()
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])
  useLayoutEffect(() => {
    if (!open) return
    const list = ref.current?.querySelector('[role=menu]')
    if (!list) return
    const place = () => keepOnScreen(list, buttonRef.current)
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [open])
  const onKeyDown = (e) => {
    if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); buttonRef.current?.focus() }
    if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault()
      const list = [...ref.current.querySelectorAll('[role=menuitem]:not(:disabled)')]
      const i = list.indexOf(document.activeElement)
      list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus()
    }
  }
  return (
    <div className={styles.menu} ref={ref} onKeyDown={onKeyDown}>
      <button ref={buttonRef} type="button" className={styles.button} aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen(o => !o)}>⋯</button>
      {open && <div className={styles.list} role="menu" aria-label={label}>
        {items.filter(Boolean).map(item => <button key={item.label} type="button" role="menuitem" disabled={item.disabled}
          onClick={() => { setOpen(false); buttonRef.current?.focus(); item.onSelect() }}>{item.label}</button>)}
      </div>}
    </div>
  )
}
