import { PAINTS_BY_ID } from '../../domain/paints/catalogue.js'
import { Tip } from '../../ui/Tip.jsx'
import { CardsTab } from './CardsTab.jsx'
import { SchemesTab } from './SchemesTab.jsx'
import styles from './SwatchBookPage.module.css'

function LayoutTip({ onDone }) {
  return <Tip onDone={onDone}>choose <strong>Lay out a scheme</strong> to turn 2 to 5 of your cards into a room scheme. Drag cards to reorder them or move them between piles; on a phone, press and hold first.</Tip>
}

// Cards and Schemes tabs. Left and right arrow keys move between them.
function Tabs({ tab, setTab, counts }) {
  const tabs = [['cards', 'Cards'], ['schemes', 'Schemes']]
  const onKey = (e, key) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = key === 'cards' ? 'schemes' : 'cards'
    setTab(next)
    document.getElementById(`tab-${next}`)?.focus()
  }
  return (
    <div className={styles.tabs} role="tablist" aria-label="Swatch book">
      {tabs.map(([key, label]) =>
        <button key={key} role="tab" id={`tab-${key}`} aria-controls={`panel-${key}`} aria-selected={tab === key} tabIndex={tab === key ? 0 : -1}
          onClick={() => setTab(key)} onKeyDown={e => onKey(e, key)}>
          {label} <span className={styles.count}>{counts[key]}</span></button>)}
    </div>
  )
}

// The swatch book: paint cards you've taken, and schemes you've saved. Kept in this browser.
// actions: openInspector, setFullScreen, choosePaint, toggleCompare, layOut, openTuner, stepShade, navigate, openSaved, buildScheme.
export function SwatchBookPage({ tab, setTab, book, saved, setSaved, activeSchemeId, compare, notify, tips, actions }) {
  return (
    <section>
      <p className="eyebrow">Saved in this browser</p><h1>Swatch book</h1>
      <Tabs tab={tab} setTab={setTab} counts={{ cards: book.count, schemes: saved.length }} />
      {tab === 'schemes' && <div role="tabpanel" id="panel-schemes" aria-labelledby="tab-schemes">
        <SchemesTab schemes={saved} setSchemes={setSaved} activeId={activeSchemeId} notify={notify} onOpen={actions.openSaved} onBuild={actions.buildScheme} />
      </div>}
      {tab === 'cards' && <div role="tabpanel" id="panel-cards" aria-labelledby="tab-cards">
        <CardsTab book={book.book} setBook={book.setBook} paintsById={PAINTS_BY_ID} compare={compare} notify={notify}
          onOpen={actions.openInspector} onFullScreen={actions.setFullScreen} onStartScheme={actions.choosePaint} onCompare={actions.toggleCompare}
          onLayOut={actions.layOut} onTune={actions.openTuner} onShade={actions.stepShade} onBrowse={() => actions.navigate('colour')}
          tip={tips.first(['layout']) && <LayoutTip onDone={() => tips.done('layout')} />} />
      </div>}
    </section>
  )
}
