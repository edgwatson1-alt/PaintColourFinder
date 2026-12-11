import { cx } from './cx.js'
import styles from './Swatch.module.css'

// A plain colour card in a grid: a square of colour with its name and number underneath.
// Tapping it opens the details, where Tune, Compare and Take a card live.
export function Swatch({ paint, selected = false, onOpen, size = 'medium', taken = false }) {
  if (!paint) return null
  const brand = paint.brandName || paint.brand
  return (
    <article className={cx(styles.swatch, size === 'small' && styles.small, selected && styles.selected)}>
      <button className={styles.open} onClick={() => onOpen?.(paint)} aria-label={`Details for ${paint.name}, ${brand}`}>
        <span className={styles.colour} style={{ background: paint.hex }} />
        {taken && <span className={styles.tag}>In your swatches</span>}
        <span className={styles.caption}>
          <strong title={paint.name}>{paint.name}</strong>
          <span>{brand} {paint.code}</span>
        </span>
      </button>
    </article>
  )
}
