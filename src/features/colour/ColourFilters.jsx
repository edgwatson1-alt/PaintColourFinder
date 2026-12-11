import { SORTS } from '../../domain/paints/search.js'
import { cx } from '../../ui/cx.js'
import { Tip } from '../../ui/Tip.jsx'
import { ChevronIcon } from '../../ui/icons.jsx'
import { BrandChips } from './BrandChips.jsx'
import styles from './ColourFilters.module.css'

// The colour count and the Filters button. Brands, sort and the colour wall are used less often,
// so they sit behind it. The first time, a tip points at the button.
export function FiltersBar({ count, open, setOpen, activeCount, showTip, onTipDone }) {
  return (
    <div className={styles.tools}>
      <span>{count} colours</span>
      <button className={cx('pill', styles.toggle)} aria-expanded={open} aria-controls="more-filters" onClick={() => { setOpen(o => !o); if (showTip) onTipDone() }}>
        Filters{activeCount ? ` (${activeCount})` : ''} <ChevronIcon down={!open} />
      </button>
      {showTip && !open && <Tip arrow="up" className={styles.coachmark} onDone={onTipDone}>
        filter by brand, sort the colours or open the colour wall here.
      </Tip>}
    </div>
  )
}

export function MoreFilters({ brands, search, showBrandChips, main, onOpenWall }) {
  return (
    <div className={styles.more} id="more-filters">
      <div className={styles.row}>
        {showBrandChips && <BrandChips brands={brands} />}
        <button className="pill" onClick={brands.showAllBrands}>All brands</button>
        {main && <button className="pill" onClick={() => brands.onlyBrand(main.brand)}>Same brand only</button>}
      </div>
      <div className={styles.row}>
        <label>Sort <select value={search.sort} onChange={e => search.setSort(e.target.value)}>{SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <button className="pill" onClick={onOpenWall}>Paint-shop colour wall</button>
      </div>
    </div>
  )
}
