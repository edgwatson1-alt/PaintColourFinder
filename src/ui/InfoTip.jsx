import { useState } from 'react'

// Info button with a tooltip: shows on hover and keyboard focus, toggles on tap.
export function InfoTip({ id, label, children, symbol = 'i' }) {
  const [open, setOpen] = useState(false)
  const closeOnEscape = (e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false) } }
  return (
    <span className={`infotip${open ? ' open' : ''}`} onMouseLeave={() => setOpen(false)}>
      <button type="button" className="infotip-button" aria-label={`About ${label}`} aria-describedby={id} aria-expanded={open}
        onClick={() => setOpen(o => !o)} onBlur={() => setOpen(false)} onKeyDown={closeOnEscape}>{symbol}</button>
      <span role="tooltip" id={id} className="infotip-text">{children}</span>
    </span>
  )
}
