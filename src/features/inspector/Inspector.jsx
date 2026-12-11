import { useEffect, useMemo, useRef, useState } from 'react'
import { labelDelta, nearest } from '../../domain/colour/engine.js'
import { CATALOGUE, lightLevel, paintLabel } from '../../domain/paints/catalogue.js'
import { TuneIcon } from '../../ui/icons.jsx'
import { ShadeSteps } from '../../ui/ShadeSteps.jsx'
import { TechnicalInfo } from './TechnicalInfo.jsx'
import { useDialogFocus } from '../../ui/useDialogFocus.js'
import { cx } from '../../ui/cx.js'
import styles from './Inspector.module.css'

// The closest paints to this one: four from its own brand and four from the others.
function findSimilar(paint) {
  return {
    same: nearest(CATALOGUE.filter(p => p.brand === paint.brand && p.id !== paint.id), paint.lab, 4),
    other: nearest(CATALOGUE.filter(p => p.brand !== paint.brand), paint.lab, 4),
  }
}

// Opening it scrolls the panel so as much of the list as possible is in view.
function SimilarPaints({ paint, onOpen }) {
  const similar = useMemo(() => findSimilar(paint), [paint])
  const ref = useRef(null)
  useEffect(() => { ref.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' }) }, [])
  const groups = [['same', `From ${paint.brandName || paint.brand}`], ['other', 'From other brands']]
  return (
    <div className={styles.similar} ref={ref}><h3>Find similar</h3>
      {groups.map(([key, title]) => <section key={key} className={styles.group} aria-label={title}><h4>{title}</h4>
        {similar[key].length
          ? similar[key].map(p => <button key={p.id} onClick={() => onOpen(p)}><i className="bezel" style={{ '--swatch': p.hex }} />{p.name}<small>{p.brandName} · {labelDelta(p.delta)}</small></button>)
          : <p className="empty-small">No other colours.</p>}
      </section>)}
    </div>
  )
}

// Details of one paint, in a side panel (a sheet on phones). Tune, Compare and Take card are here,
// not on the colour cards.
export function Inspector({ paint, active, taken, compared, onClose, onOpen, onTune, onShade, onFullScreen, onUse, onTake, onCompare }) {
  const ref = useRef(null)
  const swatchRef = useRef(null)
  useDialogFocus(ref, active)
  // A click on the page behind closes the panel, so the page has your full attention again.
  // Not while a tuner, picker or full-screen colour is open over it (active is false then),
  // nor for the toast and compare tray, which belong with it (marked data-keeps-panel).
  useEffect(() => {
    if (!active) return
    const onDown = (e) => { if (!ref.current?.contains(e.target) && !e.target.closest?.('[data-keeps-panel]')) onClose() }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [active, onClose])
  const [similarFor, setSimilarFor] = useState(null) // the paint id "Find similar" was pressed for
  return (
    <aside className={styles.inspector} ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Colour inspector">
      <button className={cx('pill', styles.close)} onClick={onClose}>Close</button>
      <h2>{paint.name}</h2>
      <p>{paint.brandName || paint.brand} {paint.code}</p>
      <div ref={swatchRef} className={styles.swatch} style={{ background: paint.hex }}><button className="pill" onClick={() => onFullScreen(paint)}>Show full screen</button></div>
      <ShadeSteps className={styles.shades} paint={paint} groupLabel="Shades" onShade={dir => onShade(paint, dir)} />
      <button className={cx('pill', styles.tune)} onClick={() => onTune(paint)}><TuneIcon /> Tune this colour</button>
      <dl>
        <div><dt>Family</dt><dd>{paint.family}</dd></div>
        <div><dt>Undertone</dt><dd>{paint.undertone?.family.replaceAll('-', ' ')}</dd></div>
        <div><dt>Light level</dt><dd>{lightLevel(paint)}</dd></div>
      </dl>
      <TechnicalInfo key={paint.id} paint={paint} />
      <div className={styles.actions}>
        <button className="primary" onClick={() => onUse(paint)}>Use in scheme</button>
        <button className={cx('pill', 'take-card')} aria-pressed={taken} aria-label={taken ? `Put back ${paint.name}` : `Take card of ${paint.name}`} onClick={() => onTake(paint, swatchRef.current)}>{taken ? 'Put back' : 'Take card'}</button>
        <button className="pill" aria-pressed={compared} onClick={() => onCompare(paint)}>{compared ? 'Remove from compare' : 'Compare'}</button>
        <button className="pill" onClick={() => setSimilarFor(paint.id)}>Find similar</button>
        <button className="pill" onClick={() => navigator.clipboard?.writeText(paintLabel(paint))}>Copy name</button>
      </div>
      {similarFor === paint.id && <SimilarPaints paint={paint} onOpen={onOpen} />}
      <p className="screen-note">Similar on screen. Paints differ in pigment, depth and finish. Compare physical samples side by side.</p>
    </aside>
  )
}
