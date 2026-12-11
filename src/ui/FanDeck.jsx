import { useEffect, useMemo, useRef, useState } from 'react'
import { buildFanDeck, cardHolding, describeCard, RINGS, SECTORS } from '../domain/colour/fanDeck.js'
import { cx } from './cx.js'
import styles from './FanDeck.module.css'

const SIZE = 520, C = SIZE / 2, R = C - 8, R0 = SIZE * 0.17
const rad = d => (d - 90) * Math.PI / 180
const pt = (r, a) => `${(C + Math.cos(rad(a)) * r).toFixed(1)} ${(C + Math.sin(rad(a)) * r).toFixed(1)}`

function cardPath(sector, ring) {
  const step = 360 / SECTORS, gap = step * 0.08
  const a0 = sector * step + gap / 2, a1 = (sector + 1) * step - gap / 2
  const r1 = R0 + ring * (R - R0) / RINGS + 1.2, r2 = R0 + (ring + 1) * (R - R0) / RINGS - 1.2
  return `M${pt(r1, a0)} L${pt(r2, a0)} A${r2} ${r2} 0 0 1 ${pt(r2, a1)} L${pt(r1, a1)} A${r1} ${r1} 0 0 0 ${pt(r1, a0)}Z`
}
const NW = R0 * 0.42, NH = R0 * 0.36
const neutralBox = (i) => ({ x: C - 2 * NW + (i % 4) * NW + 1, y: C - 1.5 * NH + Math.floor(i / 4) * NH + 1, w: NW - 2, h: NH - 2 })

// Every paint as a spread fan deck. Tap a card to see the paints behind it, each with its name and brand.
// onChoose(paint) is called when a paint in the panel is tapped; excludeIds are shown but can't be chosen.
export function FanDeck({ paints, currentId, onChoose, excludeIds = [], chooseLabel = 'Choose' }) {
  const deck = useMemo(() => buildFanDeck(paints), [paints])
  const all = useMemo(() => [...deck.neutralCards, ...deck.cards], [deck])
  const mine = currentId ? cardHolding(deck, currentId) : null
  const [activeKey, setActiveKey] = useState(null)
  const [zoom, setZoom] = useState(1)
  const svgRef = useRef(null)
  const panelRef = useRef(null)
  const deckRef = useRef(null)
  // When the fan appears, the page scrolls to it, so it's the first thing you see.
  useEffect(() => { deckRef.current?.scrollIntoView?.({ block: 'start' }) }, [])
  const active = all.find(c => c.key === activeKey) || null
  const focusKey = active?.key || mine?.key || all[0]?.key

  const select = (card, { focus = false, reveal = false } = {}) => {
    setActiveKey(card.key)
    if (focus) requestAnimationFrame(() => svgRef.current?.querySelector(`[data-key="${card.key}"]`)?.focus())
    if (reveal) requestAnimationFrame(() => panelRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }))
  }

  // Arrow keys move round the ring (left/right) and between light and deep (up/down).
  // The card nearest a place on the wheel: closest ring first, then fewest sectors round (either way).
  const sectorsApart = (a, b) => Math.min(Math.abs(a - b), SECTORS - Math.abs(a - b))
  const nearestIn = (cands, sector, ring) =>
    cands.sort((x, y) => (Math.abs(x.ring - ring) - Math.abs(y.ring - ring)) || (sectorsApart(x.sector, sector) - sectorsApart(y.sector, sector)))[0]
  const onKeyDown = (e, card) => {
    let next = null
    if (card.index !== undefined) {
      const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key]
      const n = deck.neutralCards.length
      // Left/right wrap round the neutral block; up/down move by a row, and up from the top row goes out to the ring.
      if (Math.abs(d) === 1) next = deck.neutralCards[(card.index + d + n) % n]
      else if (d) next = deck.neutralCards[card.index + d] || (e.key === 'ArrowUp' ? nearestIn([...deck.cards], 0, 0) : null)
    } else {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const dir = e.key === 'ArrowRight' ? 1 : -1
        for (let i = 1; i < SECTORS && !next; i++) {
          const s = (card.sector + dir * i + SECTORS) % SECTORS
          const inSector = deck.cards.filter(c => c.sector === s)
          if (inSector.length) next = nearestIn(inSector, s, card.ring)
        }
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        const dir = e.key === 'ArrowUp' ? 1 : -1
        next = deck.cards.filter(c => c.sector === card.sector && (dir > 0 ? c.ring > card.ring : c.ring < card.ring)).sort((x, y) => dir * (x.ring - y.ring))[0]
          || (dir < 0 ? deck.neutralCards[0] : null)
      }
    }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(card, { reveal: true }); return }
    if (next) { e.preventDefault(); select(next, { focus: true }) }
  }

  const label = (card) => `${describeCard(card)}: ${card.paints.length} ${card.paints.length === 1 ? 'paint' : 'paints'}, like ${card.rep.name}`
  const cardProps = (card) => ({
    'data-key': card.key, role: 'button', tabIndex: card.key === focusKey ? 0 : -1, 'aria-label': label(card),
    'aria-pressed': card.key === active?.key, onClick: () => select(card, { reveal: true }), onKeyDown: e => onKeyDown(e, card),
    className: cx(styles.card, card.key === mine?.key && styles.mine),
  })

  if (!all.length) return <p className="empty-small">No colours match these filters.</p>

  return (
    <div className={styles.deck} ref={deckRef}>
      <div className={styles.tools}>
        {mine && <button type="button" aria-label="Zoom to my colour" onClick={() => { setZoom(z => Math.max(z, 2)); select(mine, { focus: true, reveal: true }) }}>Zoom</button>}
        <span className={styles.zoom} role="group" aria-label="Zoom">
          <button type="button" onClick={() => setZoom(z => Math.max(1, z - 0.5))} disabled={zoom <= 1} aria-label="Zoom out">−</button>
          <button type="button" onClick={() => setZoom(z => Math.min(2.5, z + 0.5))} disabled={zoom >= 2.5} aria-label="Zoom in">+</button>
        </span>
        <span className={styles.hint}>{deck.cards.length + deck.neutralCards.length} cards · {paints.length} paints</span>
      </div>
      <div className={cx(styles.viewport, zoom > 1 && styles.zoomed)}>
        <svg ref={svgRef} className={styles.wheel} viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ width: `${zoom * 100}%` }} role="group" aria-label="Fan deck of paint colours. Use the arrow keys to move between cards.">
          <circle cx={C} cy={C} r={R + 5} className={styles.ring} />
          {deck.cards.map(card => <path key={card.key} d={cardPath(card.sector, card.ring)} fill={card.rep.hex} {...cardProps(card)} />)}
          {deck.neutralCards.length > 0 && <text className={styles.neutrals} x={C} y={C - 1.5 * NH - 9} textAnchor="middle" aria-hidden="true">NEUTRALS</text>}
          {deck.neutralCards.map(card => { const b = neutralBox(card.index); return <rect key={card.key} x={b.x} y={b.y} width={b.w} height={b.h} rx="3" fill={card.rep.hex} {...cardProps(card)} /> })}
        </svg>
      </div>
      <section className={styles.panel} ref={panelRef} aria-live="polite" aria-label="Paints like this">
        {active
          ? <>
            <h3>{active.paints.length} {active.paints.length === 1 ? 'paint' : 'paints'} like this <small>{describeCard(active)}</small></h3>
            <ul className={styles.paints}>{active.paints.map(p => {
              const used = excludeIds.includes(p.id)
              return <li key={p.id}><button type="button" disabled={used} onClick={() => onChoose(p)} aria-label={`${chooseLabel} ${p.name}, ${p.brandName}${used ? ' (in use)' : ''}`}>
                <i style={{ background: p.hex }} /><strong>{p.name}</strong><small>{used ? 'In use' : `${p.brandName}${p.code ? ` ${p.code}` : ''}`}</small>
              </button></li>
            })}</ul>
          </>
          : <p className={styles.empty}>Tap a card to see the paints behind it.</p>}
      </section>
    </div>
  )
}
