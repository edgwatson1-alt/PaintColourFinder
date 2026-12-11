import { cx } from './cx.js'
import styles from './Tip.module.css'

// A one-off tip shown on first use: a single line of help text with a "Hide tip" link.
// Pages show at most one at a time (see useTips).
export function Tip({ children, onDone, className }) {
  return (
    <div className={cx(styles.tip, className)} role="note" aria-label="Tip">
      <p><strong>Tip:</strong> {children}</p>
      <button type="button" className="text-link" onClick={onDone}>Hide tip</button>
    </div>
  )
}
