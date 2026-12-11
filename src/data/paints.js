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


function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToLab(hex) {
  let [r,g,b] = hexToRgb(hex).map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  let x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047
  let y = r * 0.2126729 + g * 0.7151522 + b * 0.0721750
  let z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883
  const f = v => v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116
  x=f(x); y=f(y); z=f(z)
  const L = 116*y-16, a=500*(x-y), bb=200*(y-z)
  const C = Math.sqrt(a*a+bb*bb)
  let h = Math.atan2(bb,a)*180/Math.PI; if(h<0) h+=360
  return [Number(L.toFixed(2)), Number(a.toFixed(2)), Number(bb.toFixed(2)), C, h]
}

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
export const PAINTS = ALL_ROWS.split('\n').map((line) => {
  const [brand,name,code,hex,family,undertone,publishedLrv] = line.trim().split('|')
  const lab4 = rgbToLab(hex)
  const lrv = publishedLrv ? Number(publishedLrv) : Math.round(lab4[0] * 0.92)
  const isNeutral = lab4[3] < 12
  return {
    id: uniqueId(`${brand}-${slug(name)}`, code),
    brand, name, code, hex, family, lab:[lab4[0],lab4[1],lab4[2]], lrv,
    undertone: { family: undertone.includes('cool') ? 'cool-blue' : undertone.includes('green') ? 'green-grey' : undertone.includes('warm') ? 'warm-yellow' : 'true-neutral', strength: isNeutral ? 'subtle' : 'clear', relative: 'typical' },
    isNeutral, description: `${isNeutral ? 'neutral' : family} paint`, status:'current',
  }
})
