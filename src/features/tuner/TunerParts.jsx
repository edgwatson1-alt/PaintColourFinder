import { cx } from '../../ui/cx.js'
import { readableInk } from './readableInk.js'
import styles from './ColourTuner.module.css'

// One neighbour in the cross: the real paint you'd get, with the direction word on it.
export function CrossTile({ word, paint, onMove, className }) {
  if (!paint) return <div className={cx(styles.tile, styles.none, className)}>No {word.toLowerCase()} paint</div>
  return (
    <button className={cx(styles.tile, className)} style={{ background: paint.hex, color: readableInk(paint.hex) }}
      onClick={onMove} aria-label={`${word}: ${paint.name}`}>
      <b>{word}</b><span>{paint.name}</span>
    </button>
  )
}

// The colour in the middle.
export function CurrentColour({ paint }) {
  return (
    <div className={styles.current} style={{ background: paint.hex, color: readableInk(paint.hex) }} role="status">
      <strong>{paint.name}</strong><span>{paint.brandName} {paint.code}</span>
    </div>
  )
}

// Dots for every colour visited; tap one to go back to it.
export function Trail({ paints, at, onJump }) {
  return (
    <ol className={styles.trail} aria-label="Your trail">
      {paints.map((p, i) => (
        <li key={i}>
          <button style={{ background: p.hex }} aria-current={i === at ? 'step' : undefined}
            onClick={() => onJump(i)} aria-label={`Back to ${p.name}`} title={p.name} />
        </li>
      ))}
    </ol>
  )
}
