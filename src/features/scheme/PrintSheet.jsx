import { createPortal } from 'react-dom'
import { SITE_URL } from '../../share/schemeImage.js'
import { orientationName } from '../../domain/room.js'
import styles from './PrintSheet.module.css'

// The one-page A4 sheet printed by "Print / Save as PDF". Hidden on screen; see PrintSheet.module.css.
export function PrintSheet({ title, scheme, roles, roomType, orientation }) {
  const about = [roomType, orientation ? `${orientationName(orientation)}-facing` : '', `built around ${scheme.main.name} (${scheme.main.brandName})`]
  return createPortal(
    <div className={styles.sheet} aria-hidden="true">
      <header><h1>{title}</h1><p>{about.filter(Boolean).join(' · ')}</p></header>
      <ol>{roles.map(r => {
        const p = scheme[r.key]
        return <li key={r.key}><i style={{ background: p.hex }} /><span><small>{r.bar}</small><strong>{p.name}</strong><em>{[p.brandName, p.code].filter(Boolean).join(' ') || 'Keeping'}</em></span></li>
      })}</ol>
      <p className={styles.foot}>{SITE_URL} · Screen and printed colours are indicative. Check real paint samples in the room before painting.</p>
    </div>,
    document.body)
}
