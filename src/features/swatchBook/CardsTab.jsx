import { useCallback, useState } from 'react'
import { CardMenu } from '../../ui/CardMenu.jsx'
import { ChevronIcon, DragIcon } from '../../ui/icons.jsx'
import { addPile, cardsInPile, deletePile, moveCard, moveCardTo, movePile, renamePile, returnCard, restoreCard, setCardPile, LAYOUT_ROLES } from '../../domain/swatchBook/swatchBook.js'
import { pileToShare } from '../../domain/swatchBook/sharing.js'
import { shareColourToWhatsApp } from '../../share/colourCard.js'
import { shareSchemeToWhatsApp } from '../../share/schemeImage.js'
import { usePressToDrag } from './usePressToDrag.js'
import { cx } from '../../ui/cx.js'
import shared from './book.module.css'
import styles from './CardsTab.module.css'

const ARROW_STEPS = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }
const cardCount = (n) => `${n} ${n === 1 ? 'card' : 'cards'}`

function EmptyBook({ onBrowse }) {
  return (
    <div className={shared.empty}>
      <div className={styles.emptyCards} aria-hidden="true"><i /><i /><i /></div>
      <p><strong>No swatches yet.</strong> Pick up a few cards on your way round: tap <em>Take card</em> on any colour.</p>
      <button className="primary" onClick={onBrowse}>Browse colours</button>
    </div>
  )
}

// Above the cards: lay out a scheme and add a pile; or, while choosing cards for a layout, how many are chosen.
function Toolbar({ selecting, chosenCount, cardTotal, onStartLayout, onFinishLayout, onCancelLayout, onAddPile }) {
  const [newPile, setNewPile] = useState('')
  const submit = (e) => { e.preventDefault(); if (onAddPile(newPile)) setNewPile('') }
  if (selecting) return (
    <div className={styles.toolbar}>
      <p className={shared.hint} role="status">Choose 2 to 5 cards. The first one you choose becomes the main walls. <strong>{chosenCount} chosen.</strong></p>
      <div className={styles.actions}>
        <button className="primary" onClick={onFinishLayout} disabled={chosenCount < 2}>Lay out scheme{chosenCount ? ` (${chosenCount})` : ''}</button>
        <button className="text-link" onClick={onCancelLayout}>Cancel</button>
      </div>
    </div>
  )
  return (
    <div className={styles.toolbar}>
      <p className={shared.hint}>{cardCount(cardTotal)}. Tap a card to see its details. Drag cards to reorder them or move them between piles (on a phone, press and hold first).</p>
      <div className={styles.actions}>
        <button className="pill" onClick={onStartLayout} disabled={cardTotal < 2}>Lay out a scheme from these cards</button>
        <form className={styles.newPile} onSubmit={submit}>
          <input aria-label="New pile name" placeholder="New pile, e.g. living room" value={newPile} onChange={e => setNewPile(e.target.value)} />
          <button type="submit" className="pill" disabled={!newPile.trim()}>Add pile</button>
        </form>
      </div>
    </div>
  )
}

// Up and down arrows that move a pile; an end pile only gets the arrow that can move it.
function PileOrder({ pile, canUp, canDown, onMove }) {
  return (
    <span className={styles.pileOrder} role="group" aria-label={`Order of ${pile.name}`}>
      {canUp && <button type="button" onClick={() => onMove(-1)} aria-label={`Move ${pile.name} up`} title="Move pile up"><ChevronIcon /></button>}
      {canDown && <button type="button" onClick={() => onMove(1)} aria-label={`Move ${pile.name} down`} title="Move pile down"><ChevronIcon down /></button>}
    </span>
  )
}

// A pile's name (or "Loose cards"), with Share on WhatsApp once it has cards, and Rename, Delete
// and up/down for real piles. place: { canUp, canDown } for real piles.
function PileHead({ pile, title, headingId, count, place, onRename, onDelete, onMove, onShare }) {
  const [renaming, setRenaming] = useState(null) // the name being typed
  if (pile && renaming !== null) return (
    <div className={styles.pileHead}>
      <form className={shared.rename} onSubmit={e => { e.preventDefault(); onRename(renaming); setRenaming(null) }}>
        <input aria-label="Pile name" value={renaming} autoFocus onChange={e => setRenaming(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setRenaming(null) } }} />
        <button type="submit" className="pill">Save name</button><button type="button" className="text-link" onClick={() => setRenaming(null)}>Cancel</button>
      </form>
    </div>
  )
  return (
    <div className={styles.pileHead}>
      <h3 id={headingId}>{pile && <span className={styles.paperclip} aria-hidden="true" />}{title} <small>{cardCount(count)}</small></h3>
      {count > 0 && <button className={cx('text-link', styles.sharePile)} onClick={onShare} aria-label={`Share ${title} on WhatsApp`}>Share on WhatsApp</button>}
      {pile && <PileOrder pile={pile} canUp={place.canUp} canDown={place.canDown} onMove={onMove} />}
      {pile && <CardMenu label={`Pile options for ${pile.name}`} items={[
        { label: 'Rename pile', onSelect: () => setRenaming(pile.name) },
        ...(place.canUp ? [{ label: 'Move pile up', onSelect: () => onMove(-1) }] : []),
        ...(place.canDown ? [{ label: 'Move pile down', onSelect: () => onMove(1) }] : []),
        { label: 'Delete pile', onSelect: onDelete },
      ]} />}
    </div>
  )
}

// One paint card. While choosing cards for a layout, it's a tick box showing its place in the order.
function BookCard({ paint, index, groupSize, selecting, chosenAt, canChoose, dragging, dragHandlers, otherPiles, on }) {
  const chosen = chosenAt >= 0
  const menu = [
    { label: 'Share on WhatsApp', onSelect: on.share },
    { label: 'Show full screen', onSelect: on.fullScreen },
    { label: 'Tune colour', onSelect: on.tune },
    { label: 'Shade lighter', onSelect: () => on.shade(1) },
    { label: 'Shade darker', onSelect: () => on.shade(-1) },
    { label: 'Start a scheme', onSelect: on.startScheme },
    { label: 'Move up', disabled: index === 0, onSelect: () => on.move(-1) },
    { label: 'Move down', disabled: index === groupSize - 1, onSelect: () => on.move(1) },
    ...otherPiles.map(p => ({ label: `Move to ${p.name}`, onSelect: () => on.moveToPile(p.id) })),
  ]
  return (
    <li data-card={paint.id} className={cx(styles.card, dragging && styles.dragging, chosen && styles.chosen)} style={{ '--i': index, '--n': groupSize }} {...dragHandlers}>
      <span className={styles.punch} aria-hidden="true" />
      {selecting
        ? <label className={styles.chip} style={{ background: paint.hex }}>
          <input type="checkbox" checked={chosen} onChange={on.choose} aria-label={`Choose ${paint.name}, ${paint.brandName}`} disabled={!chosen && !canChoose} />
          {chosen && <b className={styles.badge} aria-hidden="true">{chosenAt === 0 ? 'Main' : chosenAt + 1}</b>}
        </label>
        : <button className={styles.chip} style={{ background: paint.hex }} onClick={on.open} aria-label={`Details for ${paint.name}, ${paint.brandName}`} />}
      {!selecting && <button className={styles.remove} data-no-drag onClick={on.remove} aria-label={`Remove ${paint.name}`}>Remove</button>}
      <div className={styles.label}><strong title={paint.name}>{paint.name}</strong><span>{paint.brandName} {paint.code}</span></div>
      {!selecting && <div className={styles.tools} data-no-drag>
        <button className={shared.handle} aria-label={`Move ${paint.name}`} title="Drag to move, or use the arrow keys"
          onPointerDown={e => { e.preventDefault(); on.startDrag() }}
          onKeyDown={e => { const d = ARROW_STEPS[e.key]; if (d) { e.preventDefault(); on.move(d) } }}><DragIcon /></button>
        <CardMenu label={`Options for ${paint.name}`} items={menu} />
      </div>}
    </li>
  )
}

// The Cards tab of the swatch book: the paint cards the user has taken, in piles or loose.
export function CardsTab({ book, setBook, paintsById, notify, onOpen, onFullScreen, onStartScheme, onLayOut, onTune, onShade, onBrowse, tip }) {
  const [selecting, setSelecting] = useState(false)
  const [chosen, setChosen] = useState([]) // paint ids, in the order chosen
  const dropOnCard = useCallback((id, overId) => setBook(b => moveCardTo(b, id, overId)), [setBook])
  const dropOnPile = useCallback((id, pileId) => setBook(b => setCardPile(b, id, pileId)), [setBook])
  const drag = usePressToDrag(dropOnCard, dropOnPile, !selecting)

  const known = (c) => paintsById.has(c.id) // a paint can leave the catalogue
  const cards = book.cards.filter(known)
  if (!cards.length) return <EmptyBook onBrowse={onBrowse} />

  const removeCard = (paint) => {
    const index = book.cards.findIndex(c => c.id === paint.id), card = book.cards[index]
    setBook(b => returnCard(b, paint.id))
    notify(`${paint.name} removed`, () => setBook(b => restoreCard(b, card, index)))
  }
  const toggleChosen = (id) => setChosen(old => old.includes(id) ? old.filter(x => x !== id) : old.length >= LAYOUT_ROLES.length ? old : [...old, id])
  const stopChoosing = () => { setSelecting(false); setChosen([]) }
  const finishLayout = () => {
    const paints = chosen.map(id => paintsById.get(id)).filter(Boolean)
    if (paints.length < 2) return
    stopChoosing()
    onLayOut(paints)
  }
  const addNewPile = (name) => {
    const { book: next, pile } = addPile(book, name)
    if (!pile) return false
    setBook(next)
    notify(`Pile "${pile.name}" added. Drag cards into it, or use a card's ⋯ menu.`)
    return true
  }
  const removePile = (pile) => {
    const before = book
    setBook(b => deletePile(b, pile.id))
    notify(`Pile "${pile.name}" removed; its cards are now loose`, () => setBook(before))
  }
  // Piles first, then loose cards. Empty piles still show, so cards can be moved into them.
  // While a card is dragged out of a pile, the loose cards show too, as somewhere to drop it.
  const draggingFromPile = drag.dragging && book.cards.find(c => c.id === drag.dragging)?.pile
  const groups = [...book.piles.map(p => ({ pile: p, cards: cardsInPile(book, p.id).filter(known) })), { pile: null, cards: cardsInPile(book, null).filter(known) }]
    .filter(g => g.pile || g.cards.length || draggingFromPile)
  // Whether a pile can move up or down the list.
  const pileAt = (pile) => {
    const i = pile ? book.piles.findIndex(p => p.id === pile.id) : -1
    return { canUp: i > 0, canDown: i >= 0 && i < book.piles.length - 1 }
  }
  // Where a card can move to: the other piles, and loose cards if it's in a pile.
  const otherPilesFor = (card) => [...book.piles.filter(p => p.id !== card.pile).map(p => ({ id: p.id, name: p.name })), ...(card.pile ? [{ id: null, name: 'loose cards' }] : [])]
  const cardActions = (paint, card) => ({
    open: () => onOpen(paint), remove: () => removeCard(paint), choose: () => toggleChosen(card.id), share: () => shareColourToWhatsApp(paint),
    fullScreen: () => onFullScreen(paint), tune: () => onTune(paint), shade: (dir) => onShade(paint, dir), startScheme: () => onStartScheme(paint),
    move: (delta) => setBook(b => moveCard(b, card.id, delta)), moveToPile: (pileId) => setBook(b => setCardPile(b, card.id, pileId)),
    startDrag: () => drag.startDrag(card.id),
  })

  return (
    <div className={cx(styles.book, selecting && styles.selecting)}>
      {!selecting && tip}
      <Toolbar selecting={selecting} chosenCount={chosen.length} cardTotal={cards.length}
        onStartLayout={() => setSelecting(true)} onFinishLayout={finishLayout} onCancelLayout={stopChoosing} onAddPile={addNewPile} />
      {groups.map(({ pile, cards: group }) => {
        const headingId = `pile-${pile?.id || 'loose'}`
        const title = pile ? pile.name : book.piles.length ? 'Loose cards' : 'Your cards'
        return <section key={pile?.id || 'loose'} className={cx(styles.pile, drag.dragging && styles.dropTarget)} aria-labelledby={headingId} data-pile={pile?.id || ''}>
          <PileHead pile={pile} title={title} headingId={headingId} count={group.length}
            place={pileAt(pile)} onMove={delta => setBook(b => movePile(b, pile.id, delta))}
            onRename={name => setBook(b => renamePile(b, pile.id, name))} onDelete={() => removePile(pile)}
            onShare={() => shareSchemeToWhatsApp(pileToShare(title, group.map(c => paintsById.get(c.id))))} />
          {group.length === 0
            ? <p className={cx('empty-small', styles.dropHere)}>{pile ? "No cards here yet. Drag a card here, or use a card's ⋯ menu." : 'Drop here to take the card out of its pile.'}</p>
            : <ul className={styles.cards}>{group.map((card, i) => {
              const paint = paintsById.get(card.id)
              return <BookCard key={card.id} paint={paint} index={i} groupSize={group.length} selecting={selecting}
                chosenAt={chosen.indexOf(card.id)} canChoose={chosen.length < LAYOUT_ROLES.length} dragging={drag.dragging === card.id}
                dragHandlers={drag.cardHandlers(card.id)} otherPiles={otherPilesFor(card)} on={cardActions(paint, card)} />
            })}</ul>}
        </section>
      })}
    </div>
  )
}
