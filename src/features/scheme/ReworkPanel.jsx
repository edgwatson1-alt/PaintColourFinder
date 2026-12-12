import { describeRework } from '../../domain/scheme/rework.js'
import { cx } from '../../ui/cx.js'
import styles from './ReworkPanel.module.css'

// What the last rework did, in plain words.
function ReworkNote({ about }) {
  const { method } = about
  return (
    <div className={styles.note} role="note">
      <p><strong>{method.name}.</strong> {method.note} {about.builtFrom}</p>
      {about.changes.length > 0 && <ul className={styles.roles}>{about.changes.map(c => <li key={c.key}><strong>{c.label}:</strong> {c.name}. {c.how}</li>)}</ul>}
      {about.light && <p className={styles.light}><strong>{about.light.label}</strong> {about.light.note}</p>}
      <p className={styles.locked}>{about.locked.length ? `Kept as they are: ${about.locked.join(', ')}.` : 'Nothing is locked, so every colour except your main walls can change.'}</p>
    </div>
  )
}

// The Rework button, sitting just above the scheme cards, with what it will do or what it did.
export function ReworkPanel({ scheme, roles, orientation, onRework, onUndo, className }) {
  const about = describeRework(scheme, roles, orientation)
  return (
    <div className={cx(styles.panel, className)}>
      <button className={cx('pill', styles.rework)} onClick={onRework}>{scheme.reworked ? 'Try another mix' : 'Rework unlocked colours'}</button>
      {scheme.reworked && <button className="pill" onClick={onUndo}>Undo rework</button>}
      {scheme.reworked && about.method
        ? <ReworkNote about={about} />
        : <p className={styles.hint}>Each press tries a new mix for your <strong>unlocked</strong> colours, from gentle shades to bold contrasts. Locked colours stay as they are.</p>}
    </div>
  )
}
