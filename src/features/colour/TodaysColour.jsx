import { useRef } from 'react'
import { cx } from '../../ui/cx.js'
import styles from './TodaysColour.module.css'

// Today's colour: one strong colour a day, the same for everyone (see domain/swatchBook/todaysColour.js).
export function TodaysColour({ paint, taken, onOpen, onTake, onStart }) {
  const chipRef = useRef(null)
  return (
    <aside className={styles.today} aria-label="Today's colour">
      <button ref={chipRef} className={styles.chip} style={{ background: paint.hex }} onClick={() => onOpen(paint)} aria-label={`Details for ${paint.name}, ${paint.brandName}`} />
      <div className={styles.text}>
        <span className="eyebrow">Today's colour</span>
        <strong>{paint.name}</strong>
        <small>{paint.brandName} {paint.code}</small>
      </div>
      <div className={styles.actions}>
        <button className={cx('pill', 'take-card')} aria-pressed={taken} onClick={() => onTake(paint, chipRef.current)}>{taken ? 'Put back' : 'Take a card'}</button>
        <button className="pill" onClick={() => onStart(paint)}>Start a scheme</button>
      </div>
    </aside>
  )
}
