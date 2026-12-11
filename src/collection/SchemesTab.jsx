import { useEffect, useState } from 'react'
import { CardMenu } from './CardMenu.jsx'
import { newSchemeId, uniqueSchemeName } from './schemeNames.js'

function DragIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      {[6, 12, 18].flatMap(y => [9, 15].map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" />))}
    </svg>
  )
}

const move = (list, from, to) => {
  if (to < 0 || to >= list.length || from === to) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

const savedDate = (iso) => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}

// The Schemes tab of the swatch book: saved schemes as clipped stacks of paint chips in a card holder.
export function Schemes({ schemes, setSchemes, activeId, notify, onOpen, onBuild }) {
  const [renaming, setRenaming] = useState(null) // { id, value }
  const [dragging, setDragging] = useState(null)

  useEffect(() => {
    if (!dragging) return
    const onMove = (e) => {
      const id = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-scheme]')?.getAttribute('data-scheme')
      if (id && id !== dragging) setSchemes(old => move(old, old.findIndex(s => s.id === dragging), old.findIndex(s => s.id === id)))
    }
    const onUp = () => setDragging(null)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp) }
  }, [dragging, setSchemes])

  if (!schemes.length) {
    return <div className="book-empty wallet-empty">
      <div className="wallet-empty-holder" aria-hidden="true"><i /><i /></div>
      <p><strong>No schemes yet.</strong> Build a scheme, then tap <em>Save scheme</em> to keep it here.</p>
      <button className="primary" onClick={onBuild}>Build a scheme</button>
    </div>
  }

  const rename = (id, value) => {
    const name = value.trim()
    if (name) setSchemes(old => old.map(s => s.id === id ? { ...s, name } : s))
    setRenaming(null)
  }
  const duplicate = (s) => {
    const copy = { ...s, id: newSchemeId(), name: uniqueSchemeName(`${s.name} copy`, schemes), savedAt: new Date().toISOString() }
    setSchemes(old => { const i = old.findIndex(x => x.id === s.id); const next = [...old]; next.splice(i + 1, 0, copy); return next })
    notify(`Duplicated as ${copy.name}`, () => setSchemes(old => old.filter(x => x.id !== copy.id)))
  }
  const remove = (s) => {
    const index = schemes.findIndex(x => x.id === s.id)
    setSchemes(old => old.filter(x => x.id !== s.id))
    notify(`${s.name} deleted`, () => setSchemes(old => { if (old.some(x => x.id === s.id)) return old; const next = [...old]; next.splice(index, 0, s); return next }))
  }

  return (
    <div className="wallet">
      <p className="book-hint">{schemes.length} {schemes.length === 1 ? 'scheme' : 'schemes'}. Tap a scheme to open it.</p>
      <ul className="wallet-slots">
        {schemes.map((s, i) => {
          const chips = (s.sections || []).slice(0, 5)
          return <li key={s.id} data-scheme={s.id} className={`scheme-card${dragging === s.id ? ' dragging' : ''}${activeId === s.id ? ' active' : ''}`} style={{ '--i': i }}>
            <button className="scheme-card-open" onClick={() => onOpen(s)} aria-label={`Open ${s.name}: ${chips.map(x => `${x.role} ${x.name}`).join(', ')}`}>
              <span className="chip-stack" aria-hidden="true">
                {chips.map((x, j) => <i key={j} style={{ background: x.hex, '--j': j, '--k': chips.length }} />)}
                <b className="bulldog-clip" />
              </span>
            </button>
            <div className="scheme-card-label">
              {renaming?.id === s.id
                ? <form className="rename-form" onSubmit={e => { e.preventDefault(); rename(s.id, renaming.value) }}>
                  <input aria-label="Scheme name" value={renaming.value} autoFocus onChange={e => setRenaming({ id: s.id, value: e.target.value })} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setRenaming(null) } }} />
                  <button type="submit">Save name</button><button type="button" onClick={() => setRenaming(null)}>Cancel</button>
                </form>
                : <h3 className="name-tag">{s.name}</h3>}
              <p className="saved-meta">{[s.roomType, savedDate(s.savedAt)].filter(Boolean).join(' · ')}{activeId === s.id ? ' · Open now' : ''}</p>
              <p className="saved-colours">{chips.map(x => x.name).join(', ')}</p>
            </div>
            <div className="scheme-card-tools">
              <button className="drag-handle" aria-label={`Move ${s.name}`} title="Drag to move, or use the arrow keys"
                onPointerDown={e => { e.preventDefault(); setDragging(s.id) }}
                onKeyDown={e => { const d = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setSchemes(old => move(old, i, i + d)) } }}><DragIcon /></button>
              <CardMenu label={`Options for ${s.name}`} items={[
                { label: 'Rename', onSelect: () => setRenaming({ id: s.id, value: s.name }) },
                { label: 'Duplicate', onSelect: () => duplicate(s) },
                { label: 'Move up', disabled: i === 0, onSelect: () => setSchemes(old => move(old, i, i - 1)) },
                { label: 'Move down', disabled: i === schemes.length - 1, onSelect: () => setSchemes(old => move(old, i, i + 1)) },
                { label: 'Delete', onSelect: () => remove(s) },
              ]} />
            </div>
          </li>
        })}
      </ul>
    </div>
  )
}
