import { BRANDS, PAINTS } from '../../data/paints.js'

// Every paint, with its brand's display name attached. Built once; the rest of the app reads from here.
export const CATALOGUE = PAINTS.map(p => ({ ...p, brandName: BRANDS.find(b => b.id === p.brand)?.name || p.brand }))

export const PAINTS_BY_ID = new Map(CATALOGUE.map(p => [p.id, p]))

export const ALL_BRAND_IDS = BRANDS.map(b => b.id)

export const inBrands = (paints, brandIds) => paints.filter(p => brandIds.includes(p.brand))

// Plain-language lightness band, with the CIELAB L* figure for experts.
export function lightLevel(paint) {
  const L = paint.lab[0]
  return `${L >= 70 ? 'Light' : L >= 40 ? 'Mid' : 'Dark'}, L* ${L.toFixed(0)}`
}

// "Hague Blue (Farrow & Ball, No. 30)", for copying.
export const paintLabel = (paint) => `${paint.name} (${paint.brandName || paint.brand}, ${paint.code})`
