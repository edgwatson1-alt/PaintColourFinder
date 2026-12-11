import { useEffect, useState } from 'react'
import { PAINTS_BY_ID } from '../domain/paints/catalogue.js'
import styles from './Overlays.module.css'

// Up to four paints to compare, for this visit only.
export function CompareTray({ ids, onOpen, onClear }) {
  if (!ids.length) return null
  return (
    <aside className={styles.tray} aria-label="Compare tray"><div><strong>Compare tray</strong><span>{ids.length} of 4</span></div>
      <div className={styles.trayPaints}>
        {ids.map(id => PAINTS_BY_ID.get(id)).filter(Boolean).map(p => <button key={p.id} style={{ background: p.hex }} onClick={() => onOpen(p)}>{p.name}<small>{p.brandName}</small></button>)}
      </div>
      <button className="text-link" onClick={onClear}>Clear</button>
    </aside>
  )
}

export function Toast({ toast, onDismiss }) {
  return (
    <div role="status">{toast && <div className={styles.toast} key={toast.at}><span>{toast.message}</span>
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

export function SiteFooter({ navigate }) {
  return (
    <footer className={styles.footer}>
      <button onClick={() => navigate('about')}>About</button>
      <span>Data notice: screen colours are indicative, once you find colours you like, get the real samples and try them in the room, to see how they react to the light. This website was developed using AI software development tools.</span>
      <span>Version 1.8</span>
    </footer>
  )
}

export function NotFound({ navigate }) {
  return <section><h1>Page not found</h1><p>The address does not match a page in this app.</p><button className="pill" onClick={() => navigate('colour')}>Find a colour</button></section>
}
