import { useEffect, useState } from 'react'
import { PAINTS_BY_ID } from '../domain/paints/catalogue.js'
import { VERSION } from '../data/releases.js'
import styles from './Overlays.module.css'

// Up to four paints to compare, for this visit only.
export function CompareTray({ ids, onOpen, onClear }) {
  if (!ids.length) return null
  return (
    <aside className={styles.tray} aria-label="Compare tray" data-keeps-panel><div><strong>Compare tray</strong><span>{ids.length} of 4</span></div>
      <div className={styles.trayPaints}>
        {ids.map(id => PAINTS_BY_ID.get(id)).filter(Boolean).map(p => <button key={p.id} style={{ background: p.hex }} onClick={() => onOpen(p)}>{p.name}<small>{p.brandName}</small></button>)}
      </div>
      <button className="text-link" onClick={onClear}>Clear</button>
    </aside>
  )
}

export function Toast({ toast, onDismiss }) {
  return (
    <div role="status" aria-label="Message" data-keeps-panel>{toast && <div className={styles.toast} key={toast.at}><span>{toast.message}</span>
      {toast.undo && <button onClick={() => { toast.undo(); onDismiss() }}>Undo</button>}
      {toast.action && <button onClick={() => { toast.action.run(); onDismiss() }}>{toast.action.label}</button>}
      <button className={styles.close} onClick={onDismiss} aria-label="Dismiss">×</button></div>}</div>
  )
}

export function FullScreenColour({ paint, onClose }) {
  return <div className={styles.fullscreen} data-testid="fullscreen" style={{ background: paint.hex }} onClick={onClose}><button>{paint.name} — {paint.brandName || paint.brand}</button></div>
}

// Shown once you've scrolled a long way down the colours.
export function BackToTop() {
  const [far, setFar] = useState(() => window.scrollY > 900)
  useEffect(() => {
    const onScroll = () => setFar(window.scrollY > 900)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  if (!far) return null
  return <button className={styles.backToTop} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><span aria-hidden="true">↑</span> Back to top</button>
}

// The bar pinned to the bottom of the scheme, explore and wall pages.
export function ThumbBar({ label, onClick }) {
  return <div className={styles.thumbBar} data-testid="thumb-bar"><button onClick={onClick}>{label}</button></div>
}

// The footer's four columns. Each link opens a section of the About page.
const FOOTER_COLUMNS = [
  { title: 'About', links: [['What a colour is', 'colour'], ['Light in a room', 'light'], ['Install as an app', 'install']] },
  { title: 'Finishes', links: [['Paint finishes', 'finishes'], ['Limits of this tool', 'limits']] },
  { title: 'Privacy', text: 'Your colours and schemes stay in this browser.', links: [['Privacy', 'privacy']] },
  { title: 'Contact', text: 'Free and not linked to any paint brand.', links: [['Questions or feedback', 'contact']] },
]

function FooterColumn({ column, onAbout }) {
  return (
    <div>
      <h2>{column.title}</h2>
      {column.text && <p>{column.text}</p>}
      <ul>
        {column.links.map(([label, id]) => (
          <li key={id}><button className="text-link" onClick={() => onAbout(id)}>{label}</button></li>
        ))}
      </ul>
    </div>
  )
}

// onAbout(id) opens the About page at that section.
export function SiteFooter({ onAbout }) {
  return (
    <footer className={styles.footer}>
      <nav className={styles.columns} aria-label="Footer">
        {FOOTER_COLUMNS.map(column => <FooterColumn key={column.title} column={column} onAbout={onAbout} />)}
      </nav>
      <p className={styles.notice}>Practical tip: screen colours are indicative, once you find colours you like, get the real samples and try them in the room, to see how they react to the light. This web app was developed using AI software development tools. Version {VERSION}</p>
    </footer>
  )
}

export function NotFound({ navigate }) {
  return <section><h1>Page not found</h1><p>The address does not match a page in this app.</p><button className="pill" onClick={() => navigate('colour')}>Find a colour</button></section>
}
