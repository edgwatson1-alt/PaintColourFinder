import { cx } from '../../ui/cx.js'
import styles from './SchemeStrip.module.css'

// The whole scheme at a glance, one band per colour, under the Rework button (every screen size).
// Tapping a band opens that colour's details.
export function SchemeStrip({ scheme, roles, onPreview, className }) {
  return (
    <div className={cx(styles.strip, className)} role="group" aria-label="Your scheme at a glance">
      {roles.map(role => {
        const paint = scheme[role.key]
        return (
          <button key={role.key} className={styles.band} style={{ background: paint.hex }}
            onClick={() => onPreview(paint)} aria-label={`${paint.name}, ${role.bar.toLowerCase()}`} title={`${paint.name}, ${role.bar.toLowerCase()}`} />
        )
      })}
    </div>
  )
}
