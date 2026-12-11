import { cx } from './cx.js'
import styles from './Tip.module.css'

// A one-off tip shown on first use. It points down at what comes after it (arrow on the left or right),
// or up at what comes before it.
export function Tip({ children, onDone, arrow = 'left', className }) {
  return (
    <div className={cx(styles.tip, styles[arrow], className)} role="note" aria-label="Tip">
      <p><strong>Tip:</strong> {children}</p>
      <button type="button" onClick={onDone}>Hide tip</button>
    </div>
  )
}
