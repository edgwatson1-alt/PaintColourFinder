import { useState } from 'react'
import { technicalValues } from '../../domain/colour/technical.js'
import { shareColourCard } from '../../share/colourCard.js'
import styles from './TechnicalInfo.module.css'

const SHARE_NOTES = { copied: 'Text copied and picture saved', shared: '', cancelled: '' }

// "Technical colour information", closed until asked for: the nearest Hex, RGB, CMYK and L*a*b*,
// each with a Copy button, and Share for the whole card as text with a square picture of the colour.
export function TechnicalInfo({ paint }) {
  const [note, setNote] = useState('')
  const copy = (value, label) => navigator.clipboard?.writeText(value).then(() => setNote(`${label} copied`), () => setNote('Could not copy'))
  const share = () => shareColourCard(paint).then(result => setNote(SHARE_NOTES[result] ?? ''))
  return (
    <details className={styles.technical} onToggle={() => setNote('')}>
      <summary>Technical colour information</summary>
      <dl>
        {technicalValues(paint).map(({ label, value }) => (
          <div key={label} className={styles.row}>
            <dt>{label}</dt>
            <dd>{value}</dd>
            <button onClick={() => copy(value, label)} aria-label={`Copy ${label} ${value}`}>Copy</button>
          </div>
        ))}
      </dl>
      <div className={styles.foot}>
        <button className="pill" onClick={share}>Share this card</button>
        <span role="status">{note}</span>
      </div>
      <p className={styles.small}>Nearest screen equivalents. Paint is pigment, not light, and printers use their own colour profiles.</p>
    </details>
  )
}
