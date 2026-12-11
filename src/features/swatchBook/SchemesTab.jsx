import { useCallback, useState } from 'react'
import { copyOf, insertAfter, moveItem, moveSchemeOnto, renameScheme, restoreScheme } from '../../domain/scheme/savedSchemes.js'
import { CardMenu } from '../../ui/CardMenu.jsx'
import { DragIcon } from '../../ui/icons.jsx'
import { useDragOver } from '../../ui/useDragOver.js'

const ARROW_STEPS = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }

// "11 Dec 2026", or nothing for a missing or broken date.
const savedDate = (iso) => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}

function NoSchemes({ onBuild }) {
  return (
    <div className="book-empty wallet-empty">
      <div className="wallet-empty-holder" aria-hidden="true"><i /><i /></div>
      <p><strong>No schemes yet.</strong> Build a scheme, then tap <em>Save scheme</em> to keep it here.</p>
      <button className="primary" onClick={onBuild}>Build a scheme</button>
    </div>
  )
}

function RenameForm({ name, onSave }) {
  const [value, setValue] = useState(name)
  return (
    <form className="rename-form" onSubmit={e => { e.preventDefault(); onSave(value) }}>
      <input aria-label="Scheme name" value={value} autoFocus onChange={e => setValue(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onSave(null) } }} />
      <button type="submit">Save name</button><button type="button" onClick={() => onSave(null)}>Cancel</button>
    </form>
  )
}

// One saved scheme: a clipped stack of its colours, its name, and what you can do with it.
// on: { open, rename(name), duplicate, move(delta), remove, startDrag }
function SavedSchemeCard({ scheme, index, total, active, dragging, on }) {
  const [renaming, setRenaming] = useState(false)
  const chips = (scheme.sections || []).slice(0, 5)
  const saveName = (name) => { if (name !== null) on.rename(name); setRenaming(false) }
  return (
    <li data-scheme={scheme.id} className={`scheme-card${dragging ? ' dragging' : ''}${active ? ' active' : ''}`} style={{ '--i': index }}>
      <button className="scheme-card-open" onClick={on.open} aria-label={`Open ${scheme.name}: ${chips.map(x => `${x.role} ${x.name}`).join(', ')}`}>
        <span className="chip-stack" aria-hidden="true">
          {chips.map((x, j) => <i key={j} style={{ background: x.hex, '--j': j, '--k': chips.length }} />)}
          <b className="bulldog-clip" />
        </span>
      </button>
      <div className="scheme-card-label">
        {renaming ? <RenameForm name={scheme.name} onSave={saveName} /> : <h3 className="name-tag">{scheme.name}</h3>}
        <p className="saved-meta">{[scheme.roomType, savedDate(scheme.savedAt)].filter(Boolean).join(' · ')}{active ? ' · Open now' : ''}</p>
        <p className="saved-colours">{chips.map(x => x.name).join(', ')}</p>
      </div>
      <div className="scheme-card-tools">
        <button className="drag-handle" aria-label={`Move ${scheme.name}`} title="Drag to move, or use the arrow keys"
          onPointerDown={e => { e.preventDefault(); on.startDrag() }}
          onKeyDown={e => { const d = ARROW_STEPS[e.key]; if (d) { e.preventDefault(); on.move(d) } }}><DragIcon /></button>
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

// The Schemes tab of the swatch book: saved schemes as clipped stacks of paint chips in a card holder.
export function SchemesTab({ schemes, setSchemes, activeId, notify, onOpen, onBuild }) {
  const drag = useDragOver('data-scheme', useCallback((id, overId) => setSchemes(old => moveSchemeOnto(old, id, overId)), [setSchemes]))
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
    rename: (name) => setSchemes(old => renameScheme(old, s.id, name)),
    duplicate: () => duplicate(s),
    move: (delta) => setSchemes(old => moveItem(old, i, i + delta)),
    remove: () => remove(s),
    startDrag: () => drag.startDrag(s.id),
  })

  return (
    <div className="wallet">
      <p className="book-hint">{schemes.length} {schemes.length === 1 ? 'scheme' : 'schemes'}. Tap a scheme to open it.</p>
      <ul className="wallet-slots">
        {schemes.map((s, i) => <SavedSchemeCard key={s.id} scheme={s} index={i} total={schemes.length} active={activeId === s.id} dragging={drag.dragging === s.id} on={actions(s, i)} />)}
      </ul>
    </div>
  )
}
