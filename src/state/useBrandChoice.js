import { useMemo } from 'react'
import { BRANDS } from '../data/paints.js'
import { KEYS } from '../data/storage.js'
import { ALL_BRAND_IDS, CATALOGUE, inBrands } from '../domain/paints/catalogue.js'
import { browsedBrandIds, chosenBrandIds, shopBrandIds, toggleId } from '../domain/paints/brands.js'
import { usePersistentState } from './usePersistentState.js'

// Which brands are shown: "Your brands" from Settings, and the brand filters that choose within them.
export function useBrandChoice() {
  const [myBrands, setMyBrands] = usePersistentState(KEYS.myBrands, ALL_BRAND_IDS)
  const [filter, setFilter] = usePersistentState(KEYS.brandFilter, ALL_BRAND_IDS)

  // Lists are rebuilt from string keys, so they keep the same identity between renders and memos hold.
  const shopKey = shopBrandIds(ALL_BRAND_IDS, myBrands).join('|')
  const chosenKey = chosenBrandIds(filter, shopKey.split('|')).join('|')
  return useMemo(() => {
    const shopIds = shopKey.split('|')
    const chosenIds = chosenKey ? chosenKey.split('|') : []
    const browsedIds = browsedBrandIds(chosenIds, shopIds)
    const yours = (id) => shopIds.includes(id)
    return {
      allBrands: BRANDS,
      shopIds, // your brands
      shopBrands: BRANDS.filter(b => yours(b.id)),
      shopPaints: inBrands(CATALOGUE, shopIds),
      filter, // the brand filter's ticks (may include brands outside yours)
      chosenIds, // ticked filters within your brands
      browsedIds, // the brands actually shown
      browsedPaints: inBrands(CATALOGUE, browsedIds),
      isFiltered: chosenIds.length > 0 && chosenIds.length < shopIds.length,

      toggleFilter: (id) => setFilter(old => toggleId(old, id)),
      showAllBrands: () => setFilter(shopIds),
      onlyBrand: (id) => setFilter([id]),
      resetFilter: () => setFilter(ALL_BRAND_IDS),
      // Settings: tick or untick one of your brands. A newly ticked brand is also ticked in the filters.
      toggleMine: (id) => {
        const on = yours(id)
        setMyBrands(ALL_BRAND_IDS.filter(x => (on ? shopIds.filter(y => y !== id) : [...shopIds, id]).includes(x)))
        if (!on) setFilter(old => old.includes(id) ? old : [...old, id])
      },
      showAllMine: () => setMyBrands(ALL_BRAND_IDS),
    }
  }, [shopKey, chosenKey, filter, setFilter, setMyBrands])
}
