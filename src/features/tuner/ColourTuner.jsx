import { useRef, useState } from 'react'
import { DIALS, tune } from '../../domain/colour/tuner.js'
import { useDialogFocus } from '../../ui/useDialogFocus.js'
import { Knob, TuningWheel } from './TunerControls.jsx'
import styles from './ColourTuner.module.css'

const NO_TURNS = { light: 0, warmth: 0, strength: 0 }

// The colour tuner, dressed as a 1960s tabletop radio. The colour sits in the middle; the tall
// wheel tunes it lighter or darker, and the two knobs warmer or cooler, softer or stronger.
// Every click lands on a real paint from paints (excludeIds are skipped). onPick gets the tuned paint.
export function ColourTuner({ paint, paints, excludeIds = [], title = 'Colour tuner', pickLabel = 'See this colour', onPick, onClose }) {
  const [current, setCurrent] = useState(paint)
  const [turns, setTurns] = useState(NO_TURNS)
  const [noSignal, setNoSignal] = useState('')
  const dialogRef = useRef(null)
  useDialogFocus(dialogRef, true)

  const pool = paints.filter(p => !excludeIds.includes(p.id))
  const turn = (axis, dir) => {
    const next = tune(pool, current, axis, dir)
    const word = (dir > 0 ? DIALS[axis].up : DIALS[axis].down).toLowerCase()
    if (!next) { setNoSignal(`No ${word} paint in your brands`); return }
    setNoSignal('')
    setCurrent(next)
    setTurns(t => ({ ...t, [axis]: t[axis] + dir }))
  }
  const startAgain = () => { setCurrent(paint); setTurns(NO_TURNS); setNoSignal('') }
  const pick = () => { onPick(current); onClose() }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.radio} ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <p className={styles.maker}>{title}</p>
        <div className={styles.front}>
          <div className={styles.grille} aria-hidden="true" />
          <div className={styles.middle}>
            <div className={styles.scale} style={{ '--l': current.lab[0] }} aria-hidden="true"><span>Dark</span><span>Light</span><i /></div>
            <div className={styles.screen} style={{ background: current.hex }} />
            <p className={styles.station} role="status">
              {noSignal ? <em>{noSignal}</em> : <><strong>{current.name}</strong><span>{current.brandName} {current.code}</span></>}
            </p>
          </div>
          <TuningWheel words={DIALS.light} turns={turns.light} onTurn={dir => turn('light', dir)} />
        </div>
        <div className={styles.knobs}>
          <Knob label="Warmth" words={DIALS.warmth} turns={turns.warmth} onTurn={dir => turn('warmth', dir)} />
          <Knob label="Strength" words={DIALS.strength} turns={turns.strength} onTurn={dir => turn('strength', dir)} />
        </div>
        <div className={styles.actions}>
          {current.id !== paint.id && <button className="pill" onClick={startAgain}>Start again</button>}
          <button className="pill" onClick={onClose}>Cancel</button>
          <button className="primary" onClick={pick}>{pickLabel}</button>
        </div>
      </div>
    </div>
  )
}
