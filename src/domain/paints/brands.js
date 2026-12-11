// Which brands are shown. "Your brands" (Settings) is the set shown anywhere at all; the brand
// filters choose within it. If the filters choose nothing, every one of your brands is shown.

// Your brands, in catalogue order. Never empty: if none are ticked, all brands are shown.
export function shopBrandIds(allIds, myBrands) {
  const mine = allIds.filter(id => myBrands.includes(id))
  return mine.length ? mine : allIds
}

// The filter choices that are still among your brands.
export const chosenBrandIds = (filterIds, shopIds) => filterIds.filter(id => shopIds.includes(id))

// The brands actually being browsed.
export const browsedBrandIds = (chosenIds, shopIds) => chosenIds.length ? chosenIds : shopIds

export const toggleId = (ids, id) => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]
