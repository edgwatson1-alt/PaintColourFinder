import { useState } from 'react'
import { copyOf, insertAfter, moveItem, renameScheme, restoreScheme } from '../../domain/scheme/savedSchemes.js'
import { savedSchemeToShare } from '../../domain/swatchBook/sharing.js'
import { shareSchemeToWhatsApp } from '../../share/schemeImage.js'
import { CardMenu } from '../../ui/CardMenu.jsx'
import { cx } from '../../ui/cx.js'
import shared from './book.module.css'
import styles from './SchemesTab.module.css'

// How much of the strip each colour gets: the main walls most, the other walls next, the rest equal shares.
const stripWeight = (index) => index === 0 ? 4 : index === 1 ? 2 : 1

// "11 Dec 2026", or nothing for a missing or broken date.
const savedDate = (iso) => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}

function NoSchemes({ onBuild }) {
  return (
    <div className={shared.empty}>
      <div className={styles.emptyHolder} aria-hidden="true"><i /><i /></div>
      <p><strong>No schemes yet.</strong> Build a scheme, then tap <em>Save scheme</em> to keep it here.</p>
      <button className="primary" onClick={onBuild}>Build a scheme</button>
    </div>
  )
}

function RenameForm({ name, onSave }) {
  const [value, setValue] = useState(name)
  return (
    <form className={shared.rename} onSubmit={e => { e.preventDefault(); onSave(value) }}>
      <input aria-label="Scheme name" value={value} autoFocus onChange={e => setValue(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onSave(null) } }} />
      <button type="submit" className="pill">Save name</button><button type="button" className="pill" onClick={() => onSave(null)}>Cancel</button>
    </form>
  )
}

// Every colour in the scheme side by side, so you get a feel for it at a glance.
function SchemeStrip({ sections }) {
  return (
    <span className={styles.strip} aria-hidden="true">
      {sections.map((x, j) => <i key={j} style={{ background: x.hex, flexGrow: stripWeight(j) }} />)}
    </span>
  )
}

// A click on the card opens the scheme, unless it was on one of the card's own buttons or the rename box.
const isOwnControl = (target) => !!target.closest('button, input, form, [role="menu"]')

// One saved scheme: its colours in a strip, its name, and what you can do with it.
// on: { open, share, rename(name), duplicate, move(delta), remove }
function SavedSchemeCard({ scheme, index, total, active, on }) {
  const [renaming, setRenaming] = useState(false)
  const sections = scheme.sections || []
  const saveName = (name) => { if (name !== null) on.rename(name); setRenaming(false) }
  return (
    <li data-scheme={scheme.id} className={cx(styles.card, active && styles.active)} style={{ '--i': index }}
      onClick={e => { if (!isOwnControl(e.target)) on.open() }}>
      <button className={styles.open} onClick={on.open} aria-label={`Open ${scheme.name}: ${sections.map(x => `${x.role} ${x.name}`).join(', ')}`}>
        <SchemeStrip sections={sections} />
      </button>
      <div className={styles.label}>
        {renaming ? <RenameForm name={scheme.name} onSave={saveName} /> : <h3 className={styles.tag}>{scheme.name}</h3>}
        <p className={styles.meta}>{[scheme.roomType, savedDate(scheme.savedAt)].filter(Boolean).join(' · ')}{active ? ' · Open now' : ''}</p>
        <p className={styles.colours}>{sections.map(x => x.name).join(', ')}</p>
      </div>
      <div className={styles.tools}>
        <button className={cx('text-link', styles.share)} onClick={on.share} aria-label={`Share ${scheme.name} on WhatsApp`}>Share on WhatsApp</button>
        <CardMenu label={`Options for ${scheme.name}`} items={[
          { label: 'Rename', onSelect: () => setRenaming(true) },
          { label: 'Duplicate', onSelect: on.duplicate },
          { label: 'Move up', disabled: index === 0, onSelect: () => on.move(-1) },
          { label: 'Move down', disabled: index === total - 1, onSelect: () => on.move(1) },
          { label: 'Delete', onSelect: on.remove },
        ]} />
      </div>
    </li>
  )
}

// The Schemes tab of the swatch book: saved schemes as cards in a card holder.
export function SchemesTab({ schemes, setSchemes, activeId, notify, onOpen, onBuild }) {
  if (!schemes.length) return <NoSchemes onBuild={onBuild} />

  const duplicate = (s) => {
    const copy = copyOf(s, schemes)
    setSchemes(old => insertAfter(old, s.id, copy))
    notify(`Duplicated as ${copy.name}`, () => setSchemes(old => old.filter(x => x.id !== copy.id)))
  }
  const remove = (s) => {
    const index = schemes.findIndex(x => x.id === s.id)
    setSchemes(old => old.filter(x => x.id !== s.id))
    notify(`${s.name} deleted`, () => setSchemes(old => restoreScheme(old, s, index)))
  }
  const actions = (s, i) => ({
    open: () => onOpen(s),
    share: () => shareSchemeToWhatsApp(savedSchemeToShare(s)),
    rename: (name) => setSchemes(old => renameScheme(old, s.id, name)),
    duplicate: () => duplicate(s),
    move: (delta) => setSchemes(old => moveItem(old, i, i + delta)),
    remove: () => remove(s),
  })

  return (
    <div>
      <p className={shared.hint}>{schemes.length} {schemes.length === 1 ? 'scheme' : 'schemes'}. Tap a scheme to open it.</p>
      <ul className={styles.slots}>
        {schemes.map((s, i) => <SavedSchemeCard key={s.id} scheme={s} index={i} total={schemes.length} active={activeId === s.id} on={actions(s, i)} />)}
      </ul>
    </div>
  )
}
