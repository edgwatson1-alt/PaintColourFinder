import { cx } from './cx.js'
import styles from './ViewToggle.module.css'

// Switch between browsing the fan deck and searching for a colour.
export function ViewToggle({ view, setView, className }) {
  return (
    <div className={cx(styles.toggle, className)} role="group" aria-label="How to browse colours">
      <button type="button" aria-pressed={view === 'fan'} onClick={() => setView('fan')}>Fan deck</button>
      <button type="button" aria-pressed={view === 'search'} onClick={() => setView('search')}>Search</button>
    </div>
  )
}
