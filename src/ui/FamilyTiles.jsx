import { FAMILY_FILTERS, familyLabel } from '../domain/paints/search.js'
import styles from './FamilyTiles.module.css'

// A typical colour for each family, to paint its tile. "All" shows a little of each.
const TILE_COLOURS = {
  white: '#F4F1EA', neutral: '#CBBBA0', grey: '#9C9C98', blue: '#4E6C8C', green: '#6D8A68',
  yellow: '#E2C25E', red: '#B4473B', pink: '#E2A6A4', purple: '#7D6890', dark: '#2F2F33',
}
const ALL = `linear-gradient(90deg, ${Object.values(TILE_COLOURS).join(', ')})`

// The colour families as tiles: a block of colour with the name underneath. One can be chosen.
export function FamilyTiles({ value, onChange, label }) {
  return (
    <div className={styles.tiles} role="group" aria-label={label}>
      {FAMILY_FILTERS.map(f => (
        <button key={f} type="button" className={styles.tile} aria-pressed={value === f} onClick={() => onChange(f)}>
          <span className={styles.colour} style={{ background: TILE_COLOURS[f] || ALL }} aria-hidden="true" />
          {familyLabel(f)}
        </button>
      ))}
    </div>
  )
}
