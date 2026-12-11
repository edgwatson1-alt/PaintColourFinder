import { cx } from '../ui/cx.js'
import styles from './ProgressSteps.module.css'

const STEPS = [
  ['colour', '1', 'Colour'],
  ['room', '2', 'Room'],
  ['scheme', '3', 'Scheme'],
]

// Is a step done? Colour once one is chosen; room once you've gone on to the scheme.
function isDone(key, route, hasMain) {
  if (key === 'colour') return hasMain
  if (key === 'room') return hasMain && (route === 'scheme' || route === 'explore')
  return false
}

// 1 Colour → 2 Room → 3 Scheme (→ 4 Explore, once opened). Done steps show a tick.
export function ProgressSteps({ route, navigate, hasMain, showExplore }) {
  return (
    <nav className={styles.progress} aria-label="Progress">
      <ol className={styles.steps}>
        {STEPS.map(([key, n, label], i) => {
          const done = isDone(key, route, hasMain)
          const current = route === key
          return <li key={key} className={cx(current && styles.current, done && styles.done)}>
            {i > 0 && <span className={styles.line} aria-hidden="true" />}
            <button onClick={() => navigate(key)} aria-current={current ? 'step' : undefined}>
              <b aria-hidden="true">{done && !current ? '✓' : n}</b> {label}{done && !current && <span className="sr-only"> (done)</span>}
            </button>
          </li>
        })}
        {showExplore && <li className={route === 'explore' ? styles.current : undefined}>
          <span className={styles.line} aria-hidden="true" />
          <button onClick={() => navigate('explore')} aria-current={route === 'explore' ? 'step' : undefined}><b aria-hidden="true">4</b> Explore</button>
        </li>}
      </ol>
    </nav>
  )
}
