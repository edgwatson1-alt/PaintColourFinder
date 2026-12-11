import { useRef } from 'react'
import styles from './ColourTuner.module.css'

const DRAG_CLICK = 28   // pixels of drag per click of a dial
const WHEEL_CLICK = 60  // scroll-wheel travel per click

// Dragging a dial or scrolling over it turns it one click at a time. onStep(1) is up or right.
function useTurning(onStep, vertical) {
  const from = useRef(null), scrolled = useRef(0)
  const position = (e) => vertical ? -e.clientY : e.clientX
  return {
    onPointerDown: (e) => { from.current = position(e); e.currentTarget.setPointerCapture?.(e.pointerId) },
    onPointerMove: (e) => {
      if (from.current === null) return
      const moved = position(e) - from.current
      if (Math.abs(moved) < DRAG_CLICK) return
      from.current = position(e)
      onStep(moved > 0 ? 1 : -1)
    },
    onPointerUp: () => { from.current = null },
    onPointerCancel: () => { from.current = null },
    onWheel: (e) => {
      scrolled.current -= e.deltaY
      if (Math.abs(scrolled.current) < WHEEL_CLICK) return
      onStep(scrolled.current > 0 ? 1 : -1)
      scrolled.current = 0
    },
  }
}

// The tall tuning wheel: lighter at the top, darker at the bottom.
export function TuningWheel({ words, turns, onTurn }) {
  const turning = useTurning(onTurn, true)
  return (
    <div className={styles.wheelUnit} role="group" aria-label="Lightness">
      <button className={styles.key} onClick={() => onTurn(1)}><span aria-hidden="true">▲ </span>{words.up}</button>
      <div className={styles.wheel} style={{ '--turns': turns }} aria-hidden="true" {...turning} />
      <button className={styles.key} onClick={() => onTurn(-1)}><span aria-hidden="true">▼ </span>{words.down}</button>
    </div>
  )
}

// A round brass knob with a key either side.
export function Knob({ label, words, turns, onTurn }) {
  const turning = useTurning(onTurn, false)
  return (
    <div className={styles.knobUnit} role="group" aria-label={label}>
      <button className={styles.key} onClick={() => onTurn(-1)}>{words.down}</button>
      <div className={styles.knob} style={{ '--turns': turns }} aria-hidden="true" {...turning} />
      <button className={styles.key} onClick={() => onTurn(1)}>{words.up}</button>
      <span className={styles.knobLabel} aria-hidden="true">{label}</span>
    </div>
  )
}
