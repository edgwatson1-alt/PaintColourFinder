import { useEffect, useRef, useState } from 'react'
import { CardMenu } from './CardMenu.jsx'
import { addPile, cardsInPile, deletePile, moveCard, moveCardTo, renamePile, returnCard, restoreCard, setCardPile, LAYOUT_ROLES } from './swatchBook.js'

function DragIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      {[6, 12, 18].flatMap(y => [9, 15].map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" />))}
    </svg>
  )
}

// The Cards tab of the swatch book: the paint cards the user has taken, in piles or loose.
export function SwatchBook({ book, setBook, paintsById, compare, notify, onOpen, onFullScreen, onStartScheme, onCompare, onLayOut, onShade, onBrowse, tip }) {
  const [selecting, setSelecting] = useState(false)
  const [chosen, setChosen] = useState([]) // paint ids, in the order chosen
  const [newPile, setNewPile] = useState('')
  const [renaming, setRenaming] = useState(null) // { id, value }
  const [dragging, setDragging] = useState(null)
  const press = useRef(null) // a press on a card that may turn into a drag
  const justDragged = useRef(false)

  useEffect(() => {
    if (!dragging) return
    const onMove = (e) => {
      const id = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-card]')?.getAttribute('data-card')
      if (id && id !== dragging) setBook(b => moveCardTo(b, dragging, id))
    }
    const onUp = () => { setDragging(null); justDragged.current = true; setTimeout(() => { justDragged.current = false }, 0) }
    // While a card is being dragged with a finger, the page must not scroll.
    const noScroll = (e) => e.preventDefault()
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('touchmove', noScroll, { passive: false })
    return () => {
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('touchmove', noScroll)
    }
  }, [dragging, setBook])

  // Any card can be dragged: with a mouse once it moves a few pixels, with a finger after a short hold
  // (so a quick swipe still scrolls the page). Taps still open the card.
  const startPress = (e, id) => {
    if (selecting || e.button > 0 || e.target.closest('.book-tools, .book-remove, .card-menu')) return
    const p = { id, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' }
    if (p.touch) p.timer = setTimeout(() => { if (press.current === p) { press.current = null; navigator.vibrate?.(15); setDragging(id) } }, 350)
    press.current = p
  }
  const movePress = (e) => {
    const p = press.current
    if (!p) return
    const far = Math.hypot(e.clientX - p.x, e.clientY - p.y) > (p.touch ? 10 : 6)
    if (!far) return
    clearTimeout(p.timer); press.current = null
    if (!p.touch) setDragging(p.id)
  }
  const endPress = () => { if (press.current) { clearTimeout(press.current.timer); press.current = null } }
  const blockClickAfterDrag = (e) => { if (justDragged.current) { e.preventDefault(); e.stopPropagation() } }

  const cards = book.cards.filter(c => paintsById.has(c.id))
  if (!cards.length) {
    return <div className="book-empty">
      <div className="book-empty-cards" aria-hidden="true"><i /><i /><i /></div>
      <p><strong>Your swatch book's empty.</strong> Pick up a few cards on your way round: tap <em>Take a card</em> on any colour.</p>
      <button className="primary" onClick={onBrowse}>Browse colours</button>
    </div>
  }

  const removeCard = (paint) => {
    const index = book.cards.findIndex(c => c.id === paint.id), card = book.cards[index]
    setBook(b => returnCard(b, paint.id))
    notify(`${paint.name} removed`, () => setBook(b => restoreCard(b, card, index)))
  }
  const toggleChosen = (id) => setChosen(old => old.includes(id) ? old.filter(x => x !== id) : old.length >= LAYOUT_ROLES.length ? old : [...old, id])
  const finishLayout = () => {
    const paints = chosen.map(id => paintsById.get(id)).filter(Boolean)
    if (paints.length < 2) return
    setSelecting(false); setChosen([])
    onLayOut(paints)
  }
  const submitPile = (e) => {
    e.preventDefault()
    const { book: next, pile } = addPile(book, newPile)
    if (!pile) return
    setBook(next); setNewPile('')
    notify(`Pile "${pile.name}" added. Use a card's ⋯ menu to move cards into it.`)
  }
  const removePile = (pile) => {
    const before = book
    setBook(b => deletePile(b, pile.id))
    notify(`Pile "${pile.name}" removed; its cards are now loose`, () => setBook(before))
  }

  const groups = [...book.piles.map(p => ({ pile: p, cards: cardsInPile(book, p.id).filter(c => paintsById.has(c.id)) })), { pile: null, cards: cardsInPile(book, null).filter(c => paintsById.has(c.id)) }]
    .filter(g => g.pile || g.cards.length)

  return (
    <div className={`swatch-book${selecting ? ' selecting' : ''}`}>
      {!selecting && tip}
      <div className="book-toolbar">
        {selecting ? <>
          <p className="book-hint" role="status">Choose 2 to 5 cards. The first one you choose becomes the main walls. <strong>{chosen.length} chosen.</strong></p>
          <div className="book-toolbar-actions">
            <button className="primary" onClick={finishLayout} disabled={chosen.length < 2}>Lay out scheme{chosen.length ? ` (${chosen.length})` : ''}</button>
            <button onClick={() => { setSelecting(false); setChosen([]) }}>Cancel</button>
          </div>
        </> : <>
          <p className="book-hint">{cards.length} {cards.length === 1 ? 'card' : 'cards'}. Tap a card to see its details. Drag cards to reorder them (on a phone, press and hold first).</p>
          <div className="book-toolbar-actions">
            <button onClick={() => setSelecting(true)} disabled={cards.length < 2}>Lay out a scheme from these cards</button>
            <form className="new-pile" onSubmit={submitPile}>
              <input aria-label="New pile name" placeholder="New pile, e.g. Bedroom" value={newPile} onChange={e => setNewPile(e.target.value)} />
              <button type="submit" disabled={!newPile.trim()}>Add pile</button>
            </form>
          </div>
        </>}
      </div>

      {groups.map(({ pile, cards: group }) => {
        const title = pile ? pile.name : book.piles.length ? 'Loose cards' : 'Your cards'
        const headingId = `pile-${pile?.id || 'loose'}`
        return <section key={pile?.id || 'loose'} className="pile" aria-labelledby={headingId}>
          <div className="pile-head">
            {renaming?.id === pile?.id && pile
              ? <form className="rename-form" onSubmit={e => { e.preventDefault(); setBook(b => renamePile(b, pile.id, renaming.value)); setRenaming(null) }}>
                <input aria-label="Pile name" value={renaming.value} autoFocus onChange={e => setRenaming({ id: pile.id, value: e.target.value })} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setRenaming(null) } }} />
                <button type="submit">Save name</button><button type="button" onClick={() => setRenaming(null)}>Cancel</button>
              </form>
              : <h3 id={headingId}>{pile && <span className="paperclip" aria-hidden="true" />}{title} <small>{group.length} {group.length === 1 ? 'card' : 'cards'}</small></h3>}
            {pile && renaming?.id !== pile.id && <CardMenu label={`Pile options for ${pile.name}`} items={[
              { label: 'Rename pile', onSelect: () => setRenaming({ id: pile.id, value: pile.name }) },
              { label: 'Delete pile', onSelect: () => removePile(pile) },
            ]} />}
          </div>
          {group.length === 0
            ? <p className="empty-small">No cards in this pile yet. Use a card's ⋯ menu and choose “Move to {pile.name}”.</p>
            : <ul className="book-cards">{group.map((c, i) => {
              const paint = paintsById.get(c.id)
              const order = chosen.indexOf(c.id)
              const otherPiles = [...book.piles.filter(p => p.id !== c.pile).map(p => ({ id: p.id, name: p.name })), ...(c.pile ? [{ id: null, name: 'loose cards' }] : [])]
              return <li key={c.id} data-card={c.id} className={`book-card${dragging === c.id ? ' dragging' : ''}${order >= 0 ? ' chosen' : ''}`} style={{ '--i': i, '--n': group.length }}
                onPointerDown={e => startPress(e, c.id)} onPointerMove={movePress} onPointerUp={endPress} onPointerCancel={endPress} onClickCapture={blockClickAfterDrag}
                onContextMenu={e => { if (dragging || press.current) e.preventDefault() }}>
                <span className="punch" aria-hidden="true" />
                {selecting
                  ? <label className="book-chip" style={{ background: paint.hex }}>
                    <input type="checkbox" checked={order >= 0} onChange={() => toggleChosen(c.id)} aria-label={`Choose ${paint.name}, ${paint.brandName}`} disabled={order < 0 && chosen.length >= LAYOUT_ROLES.length} />
                    {order >= 0 && <b className="chosen-badge" aria-hidden="true">{order === 0 ? 'Main' : order + 1}</b>}
                  </label>
                  : <button className="book-chip" style={{ background: paint.hex }} onClick={() => onOpen(paint)} aria-label={`Details for ${paint.name}, ${paint.brandName}`} />}
                {!selecting && <button className="book-remove" onClick={() => removeCard(paint)} aria-label={`Remove ${paint.name}`}>Remove</button>}
                <div className="book-label"><strong title={paint.name}>{paint.name}</strong><span>{paint.brandName} {paint.code}</span></div>
                {!selecting && <div className="book-tools">
                  <button className="drag-handle" aria-label={`Move ${paint.name}`} title="Drag to move, or use the arrow keys"
                    onPointerDown={e => { e.preventDefault(); setDragging(c.id) }}
                    onKeyDown={e => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (d) { e.preventDefault(); setBook(b => moveCard(b, c.id, d)) } }}><DragIcon /></button>
                  <CardMenu label={`Options for ${paint.name}`} items={[
                    { label: 'Show full screen', onSelect: () => onFullScreen(paint) },
                    { label: 'Shade lighter', onSelect: () => onShade(paint, 1) },
                    { label: 'Shade darker', onSelect: () => onShade(paint, -1) },
                    { label: 'Start a scheme', onSelect: () => onStartScheme(paint) },
                    { label: compare.includes(paint.id) ? 'Remove from compare' : 'Compare', onSelect: () => onCompare(paint) },
                    { label: 'Move up', disabled: i === 0, onSelect: () => setBook(b => moveCard(b, c.id, -1)) },
                    { label: 'Move down', disabled: i === group.length - 1, onSelect: () => setBook(b => moveCard(b, c.id, 1)) },
                    ...otherPiles.map(p => ({ label: `Move to ${p.name}`, onSelect: () => setBook(b => setCardPile(b, c.id, p.id)) })),
                  ]} />
                </div>}
              </li>
            })}</ul>}
        </section>
      })}
    </div>
  )
}
