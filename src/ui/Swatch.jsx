import { cx } from './cx.js'
import { TuneIcon } from './icons.jsx'
import styles from './Swatch.module.css'

// A paint card in a grid: the colour, its name and brand, and what you can do with it.
export function Swatch({ paint, selected = false, onOpen, size = 'medium', onCompare, onTake, onTune, compareLabel = 'Compare', taken = false }) {
  if (!paint) return null
  const brand = paint.brandName || paint.brand
  return (
    <article className={cx(styles.swatch, size === 'small' && styles.small, selected && styles.selected)}>
      {taken && <span className={styles.tag}>In your swatch book</span>}
      <button className={styles.colour} style={{ background: paint.hex }} onClick={() => onOpen?.(paint)} aria-label={`Details for ${paint.name}, ${brand}`} />
      <div className={styles.caption}>
        <strong title={paint.name}>{paint.name}</strong>
        <span>{brand} {paint.code}</span>
        {paint.undertone && <small>{paint.undertone.relative}, {paint.undertone.strength}</small>}
      </div>
      {onTune && <button className={styles.tune} onClick={() => onTune(paint)} aria-label={`Tune ${paint.name}: lighter, darker, warmer or cooler`}><TuneIcon /> Tune colour</button>}
      <div className={styles.actions}>
        <button type="button" onClick={() => onOpen?.(paint)}>Details</button>
        <button type="button" onClick={() => onCompare?.(paint)}>{compareLabel}</button>
        <button type="button" className="take-card" aria-pressed={taken} aria-label={taken ? `Put back ${paint.name}` : `Take a card of ${paint.name}`}
          onClick={e => onTake?.(paint, e.currentTarget.closest('article'))}>{taken ? 'Put back' : 'Take a card'}</button>
      </div>
    </article>
  )
}
