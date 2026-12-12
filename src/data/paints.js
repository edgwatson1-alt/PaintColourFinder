import { hexToLab, hexToLabExact, labToLch } from '../domain/colour/engine.js'
import { paintFamily } from '../domain/paints/family.js'
import { LICK_ROWS } from './brands/lick.js'
import { FARROW_BALL_ROWS } from './brands/farrow-ball.js'
import { LITTLE_GREENE_ROWS } from './brands/little-greene.js'
import { DULUX_ROWS } from './brands/dulux.js'
import { CROWN_ROWS } from './brands/crown.js'
import { JOHNSTONES_ROWS } from './brands/johnstones.js'
import { VALSPAR_ROWS } from './brands/valspar.js'
import { MYLANDS_ROWS } from './brands/mylands.js'
import { COAT_ROWS } from './brands/coat.js'
import { EDWARD_BULMER_ROWS } from './brands/edward-bulmer.js'
import { ZOFFANY_ROWS } from './brands/zoffany.js'

export const BRANDS = [
  { id: 'dulux', name: 'Dulux', group: 'mainstream' },
  { id: 'crown', name: 'Crown', group: 'mainstream' },
  { id: 'johnstones', name: "Johnstone's", group: 'mainstream' },
  { id: 'valspar', name: 'Valspar', group: 'mainstream' },
  { id: 'farrow-ball', name: 'Farrow & Ball', group: 'specialist' },
  { id: 'little-greene', name: 'Little Greene', group: 'specialist' },
  { id: 'lick', name: 'Lick', group: 'specialist' },
  { id: 'mylands', name: 'Mylands', group: 'specialist' },
  { id: 'coat', name: 'Coat', group: 'specialist' },
  { id: 'edward-bulmer', name: 'Edward Bulmer', group: 'specialist' },
  { id: 'zoffany', name: 'Zoffany', group: 'specialist' },
]

// Brands with sourced, cross-referenced ranges live in ./brands/*.js
// (same row format, optional 7th column = published LRV).
const ALL_ROWS = [DULUX_ROWS, CROWN_ROWS, JOHNSTONES_ROWS, VALSPAR_ROWS, LICK_ROWS, FARROW_BALL_ROWS, LITTLE_GREENE_ROWS,
  MYLANDS_ROWS, COAT_ROWS, EDWARD_BULMER_ROWS, ZOFFANY_ROWS].map(r => r.trim()).join('\n')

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

// One row per paint: brand|name|code|hex|source band|undertone|published LRV (optional).
// The source band is the colour group the source website used; it's kept for reference only,
// because sites disagree. The family is worked out from the colour (see domain/paints/family.js).
function paintFromRow(line) {
  const [brand, name, code, hex, , undertone, publishedLrv] = line.trim().split('|')
  const lab = hexToLab(hex)
  const family = paintFamily({ brand, name, lab })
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
