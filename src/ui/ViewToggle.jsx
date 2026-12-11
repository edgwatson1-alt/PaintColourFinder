import { cx } from './cx.js'
import styles from './ViewToggle.module.css'

// Switch between searching for a colour and browsing the fan deck.
export function ViewToggle({ view, setView, className }) {
  return (
    <div className={cx(styles.toggle, className)} role="group" aria-label="How to browse colours">
      <button type="button" aria-pressed={view === 'search'} onClick={() => setView('search')}><span aria-hidden="true">⌕ </span>Search</button>
      <button type="button" aria-pressed={view === 'fan'} onClick={() => setView('fan')}><span aria-hidden="true">◔ </span>Fan deck</button>
    </div>
  )
}
