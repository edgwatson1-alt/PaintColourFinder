import { useRef, useState } from 'react'
import { filterPicker } from '../../domain/paints/search.js'
import { useDialogFocus } from '../../ui/useDialogFocus.js'
import { ShowMore } from '../../ui/ShowMore.jsx'
import { usePaged } from '../../ui/usePaged.js'
import { ViewToggle } from '../../ui/ViewToggle.jsx'
import { FanDeck } from '../../ui/FanDeck.jsx'
import { FamilyRow } from '../../ui/FamilyRow.jsx'
import styles from './ColourPicker.module.css'

// One colour to choose in the picker. Colours already in the scheme are shown but can't be chosen.
function PickerChoice({ paint, used, title, onChoose }) {
  return (
    <button disabled={used} title={title} onClick={() => onChoose(paint)}>
      <i style={{ background: paint.hex }} /><span>{paint.name}</span><small>{used ? 'In use' : paint.brandName}</small>
    </button>
  )
}

// Choose a colour, by searching or from the fan deck. extra: { title, items } shown above the paints
// (e.g. wood floors). Choosing calls onPick, then closes.
export function ColourPicker({ title, paints, extra, excludeIds = [], currentId, onPick, onClose, view, setView }) {
  const [query, setQuery] = useState('')
  const [family, setFamily] = useState('all')
  const dialogRef = useRef(null)
  useDialogFocus(dialogRef, true)
  const term = query.trim().toLowerCase()
  const list = filterPicker(paints, { query, family })
  const paged = usePaged(`${term}|${family}`)
  const choose = (paint) => { onPick(paint); onClose() }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.picker} ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        {/* Pinned: title, view switch, search and families never scroll away or sit under the colours. */}
        <div className={styles.top}>
          <div className={styles.head}><h2>{title}</h2><button className="text-link" onClick={onClose}>Cancel</button></div>
          <ViewToggle className={styles.toggle} view={view} setView={setView} />
          {view === 'search' && <>
            <input className="search" aria-label="Filter colours" placeholder="Filter by name, brand or number" value={query} onChange={e => setQuery(e.target.value)} autoFocus />
            <FamilyRow className={styles.families} label="Picker families" value={family} onChange={setFamily} />
          </>}
        </div>
        <div className={styles.body}>
          {extra && <section aria-label={extra.title}>
            <h3>{extra.title}</h3>
            <div className={styles.grid}>
              {extra.items.filter(p => !term || p.name.toLowerCase().includes(term)).map(p =>
                <PickerChoice key={p.id} paint={p} used={excludeIds.includes(p.id)} title={p.name} onChoose={choose} />)}
            </div>
            <h3>Paint colours</h3>
          </section>}
          {view === 'fan'
            ? <FanDeck paints={paints} currentId={currentId} excludeIds={excludeIds} chooseLabel="Choose" onChoose={choose} />
            : <div className={styles.grid}>
              {list.slice(0, paged.limit).map(p => {
                const used = excludeIds.includes(p.id)
                return <PickerChoice key={p.id} paint={p} used={used} title={used ? 'Already used in this scheme' : `${p.name} — ${p.brandName}`} onChoose={choose} />
              })}
              <ShowMore total={list.length} paged={paged} />
              {!list.length && <p className="empty-small">No colours match.</p>}
            </div>}
        </div>
      </div>
    </div>
  )
}
