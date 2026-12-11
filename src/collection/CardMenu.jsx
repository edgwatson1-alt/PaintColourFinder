import { useEffect, useRef, useState } from 'react'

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
    <div className="card-menu" ref={ref} onKeyDown={onKeyDown}>
      <button ref={buttonRef} type="button" className="card-menu-button" aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen(o => !o)}>⋯</button>
      {open && <div className="card-menu-list" role="menu" aria-label={label}>
        {items.filter(Boolean).map(item => <button key={item.label} type="button" role="menuitem" disabled={item.disabled}
          onClick={() => { setOpen(false); buttonRef.current?.focus(); item.onSelect() }}>{item.label}</button>)}
      </div>}
    </div>
  )
}
