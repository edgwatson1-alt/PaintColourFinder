import { FAMILY_FILTERS, familyLabel } from '../domain/paints/search.js'
import { cx } from './cx.js'
import styles from './FamilyRow.module.css'
import { ToggleButton } from './ToggleButton.jsx'

// Colour families to filter by: All, Whites, Greys, Blues…
export function FamilyRow({ value, onChange, label, className }) {
  return (
    <div className={cx(styles.row, className)} aria-label={label}>
      {FAMILY_FILTERS.map(f => <ToggleButton key={f} on={value === f} onClick={() => onChange(f)}>{familyLabel(f)}</ToggleButton>)}
    </div>
  )
}
