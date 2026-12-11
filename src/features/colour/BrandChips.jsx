import chips from '../../ui/chips.module.css'

// Tick boxes for the brand filter. A brand looks ticked when it is among the brands being shown.
export function BrandChips({ brands }) {
  return (
    <fieldset className={chips.chips}><legend>Brands</legend>
      {brands.shopBrands.map(b => <label key={b.id} className={brands.browsedIds.includes(b.id) ? chips.checked : undefined}>
        <input type="checkbox" checked={brands.filter.includes(b.id)} onChange={() => brands.toggleFilter(b.id)} />{b.name}
      </label>)}
    </fieldset>
  )
}
