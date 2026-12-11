import { useMemo, useRef } from 'react'
import { CROSS, neighbour } from '../../domain/colour/tuner.js'
import { cx } from '../../ui/cx.js'
import { useDialogFocus } from '../../ui/useDialogFocus.js'
import { CrossTile, CurrentColour, Trail } from './TunerParts.jsx'
import { useTuningTrail } from './useTuningTrail.js'
import styles from './ColourTuner.module.css'

const KEYS = { ArrowUp: 'Lighter', ArrowDown: 'Darker', ArrowLeft: 'Cooler', ArrowRight: 'Warmer' }

// The colour tuner, as a cross: the colour in the middle and, around it, the real paint you'd get
// lighter, darker, cooler or warmer, with softer and stronger below. Tap a neighbour to move to it.
// Back and Next retrace your steps. excludeIds are never offered. onPick gets the chosen paint.
export function ColourTuner({ paint, paints, excludeIds = [], title = 'Colour tuner', pickLabel = 'See this colour', onPick, onClose }) {
  const dialogRef = useRef(null)
  useDialogFocus(dialogRef, true)
  const trail = useTuningTrail(paint)
  const { current, links } = trail

  const pool = useMemo(() => paints.filter(p => !excludeIds.includes(p.id)), [paints, excludeIds])
  const around = useMemo(() => Object.fromEntries(CROSS.map(c =>
    [c.word, { ...c, paint: neighbour(links, pool, current, c.axis, c.dir) }])), [links, pool, current])

  const tile = (word, className) => {
    const n = around[word]
    return <CrossTile word={word} paint={n.paint} className={className} onMove={() => trail.move(n.paint, n.axis, n.dir)} />
  }
  const onKeyDown = (e) => {
    const n = around[KEYS[e.key]]
    if (n?.paint) { e.preventDefault(); trail.move(n.paint, n.axis, n.dir) }
  }
  const pick = () => { onPick(current); onClose() }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.dialog} ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        onClick={e => e.stopPropagation()} onKeyDown={onKeyDown}>
        <header className={styles.head}>
          <h2>{title}</h2>
          <button className={styles.close} onClick={onClose}>Close</button>
        </header>
        <div className={styles.cross}>
          {tile('Lighter', styles.up)}
          {tile('Cooler', styles.left)}
          <CurrentColour paint={current} />
          {tile('Warmer', styles.right)}
          {tile('Darker', styles.down)}
        </div>
        <div className={styles.pair}>{tile('Softer')}{tile('Stronger')}</div>
        <Trail paints={trail.paints} at={trail.at} onJump={trail.jump} />
        <div className={styles.actions}>
          <button className={styles.step} onClick={trail.back} disabled={trail.at === 0}>‹ Back</button>
          <button className={cx('primary', styles.use)} onClick={pick}>{pickLabel}</button>
          <button className={styles.step} onClick={trail.next} disabled={trail.at === trail.paints.length - 1}>Next ›</button>
        </div>
      </div>
    </div>
  )
}
