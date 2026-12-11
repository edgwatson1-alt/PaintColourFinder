import { SORTS } from '../../domain/paints/search.js'
import { BrandChips } from './BrandChips.jsx'

// The colour count and the Filters button. Brands, sort and the colour wall are used less often,
// so they sit behind it. The first time, a tip points at the button.
export function FiltersBar({ count, open, setOpen, activeCount, showTip, onTipDone }) {
  return (
    <div className="grid-tools">
      <span>{count} colours</span>
      <button className="filters-toggle" aria-expanded={open} aria-controls="more-filters" onClick={() => { setOpen(o => !o); if (showTip) onTipDone() }}>
        Filters{activeCount ? ` (${activeCount})` : ''} <span aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>
      {showTip && !open && <div className="coachmark" role="note" aria-label="Tip">
        <p><strong>Tip:</strong> filter by brand, sort the colours or open the colour wall here.</p>
        <button type="button" onClick={onTipDone}>Got it</button>
      </div>}
    </div>
  )
}

export function MoreFilters({ brands, search, showBrandChips, main, onOpenWall }) {
  return (
    <div className="more-filters" id="more-filters">
      <div className="filter-row">
        {showBrandChips && <BrandChips brands={brands} />}
        <button onClick={brands.showAllBrands}>All brands</button>
        {main && <button onClick={() => brands.onlyBrand(main.brand)}>Same brand only</button>}
      </div>
      <div className="filter-row">
        <label>Sort <select value={search.sort} onChange={e => search.setSort(e.target.value)}>{SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <button onClick={onOpenWall}>Paint-shop colour wall</button>
      </div>
    </div>
  )
}
