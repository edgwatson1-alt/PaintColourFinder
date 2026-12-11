import { hexToLab, hexToLabExact, labToLch } from '../domain/colour/engine.js'
import { LICK_ROWS } from './brands/lick.js'
import { FARROW_BALL_ROWS } from './brands/farrow-ball.js'
import { LITTLE_GREENE_ROWS } from './brands/little-greene.js'
import { DULUX_ROWS } from './brands/dulux.js'
import { CROWN_ROWS } from './brands/crown.js'
import { JOHNSTONES_ROWS } from './brands/johnstones.js'
import { VALSPAR_ROWS } from './brands/valspar.js'

export const BRANDS = [
  { id: 'dulux', name: 'Dulux', group: 'mainstream' },
  { id: 'crown', name: 'Crown', group: 'mainstream' },
  { id: 'johnstones', name: "Johnstone's", group: 'mainstream' },
  { id: 'valspar', name: 'Valspar', group: 'mainstream' },
  { id: 'farrow-ball', name: 'Farrow & Ball', group: 'specialist' },
  { id: 'little-greene', name: 'Little Greene', group: 'specialist' },
  { id: 'lick', name: 'Lick', group: 'specialist' },
]

// Brands with sourced, cross-referenced ranges live in ./brands/*.js
// (same row format, optional 7th column = published LRV).
const ALL_ROWS = [DULUX_ROWS, CROWN_ROWS, JOHNSTONES_ROWS, VALSPAR_ROWS, LICK_ROWS, FARROW_BALL_ROWS, LITTLE_GREENE_ROWS].map(r => r.trim()).join('\n')

const usedIds = new Set()
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// Ids come from the name, so saved swatch books keep working; a clash gets the product code added.
function uniqueId(base, code) {
  let id = base
  if (usedIds.has(id)) id = `${base}-${slug(code || '') || 'x'}`
  for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`
  usedIds.add(id)
  return id
}
// The stored undertone word, as one of four undertone families.
function undertoneFamily(word) {
  if (word.includes('cool')) return 'cool-blue'
  if (word.includes('green')) return 'green-grey'
  if (word.includes('warm')) return 'warm-yellow'
  return 'true-neutral'
}

// One row per paint: brand|name|code|hex|family|undertone|published LRV (optional).
function paintFromRow(line) {
  const [brand, name, code, hex, family, undertone, publishedLrv] = line.trim().split('|')
  const lab = hexToLab(hex)
  // Light reflectance value: the published figure, or an estimate from lightness.
  const lrv = publishedLrv ? Number(publishedLrv) : Math.round(lab[0] * 0.92)
  const isNeutral = labToLch(hexToLabExact(hex))[1] < 12
  return {
    id: uniqueId(`${brand}-${slug(name)}`, code),
    brand, name, code, hex, family, lab, lrv,
    undertone: { family: undertoneFamily(undertone), strength: isNeutral ? 'subtle' : 'clear', relative: 'typical' },
    isNeutral, description: `${isNeutral ? 'neutral' : family} paint`, status: 'current',
  }
}

export const PAINTS = ALL_ROWS.split('\n').map(paintFromRow)
