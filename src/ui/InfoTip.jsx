import { useState } from 'react'
import { cx } from './cx.js'
import styles from './InfoTip.module.css'

// Info button with a tooltip: shows on hover and keyboard focus, toggles on tap.
export function InfoTip({ id, label, children, symbol = 'i', className }) {
  const [open, setOpen] = useState(false)
  const closeOnEscape = (e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false) } }
  return (
    <span className={cx(styles.infotip, open && styles.open, className)} onMouseLeave={() => setOpen(false)}>
      <button type="button" className={styles.button} aria-label={`About ${label}`} aria-describedby={id} aria-expanded={open}
        onClick={() => setOpen(o => !o)} onBlur={() => setOpen(false)} onKeyDown={closeOnEscape}>{symbol}</button>
      <span role="tooltip" id={id} className={styles.text}>{children}</span>
    </span>
  )
}
