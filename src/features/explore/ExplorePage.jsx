import { relatedColours } from '../../domain/colour/engine.js'
import { InfoTip } from '../../ui/InfoTip.jsx'
import { Swatch } from '../../ui/Swatch.jsx'
import styles from './ExplorePage.module.css'

// Step 4: colours related to yours on the colour wheel, a few for each relationship.
// actions: openInspector, toggleCompare, stepShade, navigate.
export function ExplorePage({ main, paints, example, book, actions }) {
  if (!main) return (
    <section><h1>Choose a colour first</h1><p>Explore More Colours opens from a complete scheme.</p><button className="pill" onClick={() => actions.navigate('colour')}>Choose a colour</button></section>
  )
  return (
    <section>
      <button className="back-button" onClick={() => actions.navigate('scheme')}><span aria-hidden="true">← </span>Back to {example ? 'example scheme' : 'your scheme'}</button>
      <p className="eyebrow">Step 4</p><h1>Explore more colours</h1>
      <h2>Colour wheel</h2>
      <div className={styles.relationships}>{relatedColours(paints, main).map(rel =>
        <section className={styles.section} key={rel.name}>
          <div className={styles.head}><h3>{rel.name}</h3><InfoTip id={`tip-${rel.name.toLowerCase()}`} label={rel.name}>{rel.detail}</InfoTip></div>
          <p>{rel.note}</p>
          <div className={styles.strip}>{rel.paints.map(p =>
            <Swatch key={p.id} paint={p} size="small" taken={book.has(p.id)}
              onOpen={actions.openInspector} onCompare={actions.toggleCompare} onTake={book.toggleCard} onShade={actions.stepShade} />)}
          </div>
        </section>
      )}</div>
    </section>
  )
}
