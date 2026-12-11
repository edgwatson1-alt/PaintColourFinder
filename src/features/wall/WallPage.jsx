import styles from './WallPage.module.css'

// Every paint in the current search as a wall of small chips, like a paint shop's colour wall.
export function WallPage({ search, onOpen, navigate }) {
  return (
    <section><p className="eyebrow">Browse</p><h1>Paint-shop colour wall</h1><p>Each paint appears once. The wall respects the selected brands.</p>
      <div className={styles.controls}><button className="pill" onClick={() => search.setSort('light')}>Light to dark</button><button className="pill" onClick={() => navigate('colour')}>Back to search</button></div>
      <div className={styles.wall}>
        {search.results.map(p => <button key={p.id} className={styles.chip} title={`${p.name} — ${p.brandName}`} style={{ background: p.hex }} onClick={() => onOpen(p)}><span>{p.name}</span></button>)}
      </div>
    </section>
  )
}
