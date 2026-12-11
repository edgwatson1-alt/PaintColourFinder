import { useState } from 'react'
import { ShowMore } from '../../ui/ShowMore.jsx'
import { usePaged } from '../../ui/usePaged.js'
import { Swatch } from '../../ui/Swatch.jsx'
import { Tip } from '../../ui/Tip.jsx'
import { ViewToggle } from '../../ui/ViewToggle.jsx'
import { BrandChips } from './BrandChips.jsx'
import { FiltersBar, MoreFilters } from './ColourFilters.jsx'
import { FanDeck } from '../../ui/FanDeck.jsx'
import { TodaysColour } from './TodaysColour.jsx'
import { FamilyRow } from '../../ui/FamilyRow.jsx'
import { cx } from '../../ui/cx.js'
import styles from './ColourPage.module.css'

// The chosen colour, with the way on to step 2. Tap the colour to open its card.
function NextBar({ main, isStatic, onOpen, onNext }) {
  return (
    <div className={cx(styles.nextBar, isStatic && styles.static)} role="region" aria-label="Next step">
      <button className={styles.yours} onClick={() => onOpen(main)} aria-label={`Your colour: ${main.name}. See its details`}>
        <i className="bezel" style={{ '--swatch': main.hex }} aria-hidden="true" />
        <span><small>Your colour</small><strong>{main.name}</strong><small>{main.brandName}</small></span>
      </button>
      <button className="next-button" onClick={onNext}>Next: your room <span aria-hidden="true">→</span></button>
    </div>
  )
}

function PaintGrid({ search, mainId, book, actions }) {
  const paged = usePaged(search.listKey)
  const { results } = search
  return <>
    <div className={styles.grid}>{results.slice(0, paged.limit).map(p =>
      <Swatch key={p.id} paint={p} selected={p.id === mainId} onOpen={actions.openInspector} onCompare={actions.toggleCompare}
        onTake={book.toggleCard} onTune={actions.openTuner} taken={book.has(p.id)} />)}</div>
    <ShowMore total={results.length} paged={paged} />
  </>
}

function NoMatches({ onClear }) {
  return <div className="empty-small"><p>No colours match these filters.</p><button className="text-link" onClick={onClear}>Clear filters</button></div>
}

// The one tip for this view, until the user has seen it: the filters, then taking a card (search)
// or using the fan.
function ColourTip({ tips, view }) {
  const tip = tips.first(['filters', view === 'fan' ? 'fan' : 'take'])
  if (tip === 'filters') return <Tip onDone={() => tips.done('filters')}>open <strong>Filters</strong> to filter by brand, sort the colours or open the colour wall.</Tip>
  if (tip === 'take') return <Tip onDone={() => tips.done('take')}>like a colour? Tap <strong>Take a card</strong> to keep it in your swatches. Tap the colour itself for its details.</Tip>
  if (tip === 'fan') return <Tip onDone={() => tips.done('fan')}>tap any card in the fan to see the paints behind it, with their brands. Use <strong>+</strong> to zoom in.</Tip>
  return null
}

// The page heading: step 1 of the wizard, or the Explore page on its own.
function Heading({ standalone, onExample }) {
  if (standalone) return <div className={styles.heading}><h1>Explore colours</h1></div>
  return <div className={styles.heading}><div><p className="eyebrow">Step 1</p><h1>A colour you like</h1></div><button className="text-link" onClick={onExample}>See an example</button></div>
}

// Step 1: find a colour you like, by searching or from the fan deck.
// standalone: the Explore page, just the fan deck and search, without the wizard's heading,
// today's colour or the way on to step 2.
// actions: openInspector, toggleCompare, openTuner, choosePaint, startExample, navigate.
export function ColourPage({ brands, search, view, setView, main, today, book, tips, actions, standalone = false }) {
  const [filtersOpen, setFiltersOpen] = useState(false)
  const fan = view === 'fan'
  const activeFilters = (brands.isFiltered ? 1 : 0) + (search.sort !== 'family' ? 1 : 0)
  const clearFilters = () => { search.clear(); brands.resetFilter() }

  return (
    <section>
      <Heading standalone={standalone} onExample={actions.startExample} />
      {today && !standalone && <TodaysColour paint={today} taken={book.has(today.id)} onOpen={actions.openInspector} onTake={book.toggleCard} onStart={actions.choosePaint} />}
      <ViewToggle view={view} setView={setView} />
      {!fan && <>
        <label className={styles.searchLabel} htmlFor="paint-search">Search by name or number</label>
        <input id="paint-search" className="search" value={search.query} onChange={e => search.setQuery(e.target.value)} placeholder="Try Hague, Red 03 or No. 30" />
        <FamilyRow label="Colour families" value={search.family} onChange={search.setFamily} />
      </>}
      <FiltersBar count={fan ? brands.browsedPaints.length : search.results.length} open={filtersOpen} setOpen={setFiltersOpen} activeCount={activeFilters}
        showTip={!tips.isSeen('filters')} onTipDone={() => tips.done('filters')} />
      {filtersOpen && <MoreFilters brands={brands} search={search} showBrandChips={!fan} main={main} onOpenWall={() => actions.navigate('wall')} />}
      {main && !standalone && <NextBar main={main} isStatic={filtersOpen} onOpen={actions.openInspector} onNext={() => actions.navigate('room')} />}
      {fan && <div className={styles.fanBrands}><BrandChips brands={brands} />{brands.isFiltered && <button className="pill" onClick={brands.showAllBrands}>All brands</button>}</div>}
      <ColourTip tips={tips} view={view} />
      {fan
        ? <FanDeck paints={brands.browsedPaints} currentId={main?.id} chooseLabel="See" onChoose={actions.openInspector} />
        : search.results.length ? <PaintGrid search={search} mainId={main?.id} book={book} actions={actions} /> : <NoMatches onClear={clearFilters} />}
    </section>
  )
}
