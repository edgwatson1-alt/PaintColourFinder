import { LICK_ROWS } from './brands/lick.js'
import { FARROW_BALL_ROWS } from './brands/farrow-ball.js'
import { LITTLE_GREENE_ROWS } from './brands/little-greene.js'

export const BRANDS = [
  { id: 'dulux', name: 'Dulux', group: 'mainstream' },
  { id: 'crown', name: 'Crown', group: 'mainstream' },
  { id: 'johnstones', name: "Johnstone's", group: 'mainstream' },
  { id: 'valspar', name: 'Valspar', group: 'mainstream' },
  { id: 'farrow-ball', name: 'Farrow & Ball', group: 'specialist' },
  { id: 'little-greene', name: 'Little Greene', group: 'specialist' },
  { id: 'lick', name: 'Lick', group: 'specialist' },
]

const rows = `
dulux|Chic Shadow|Mist 2|#B9BBB0|grey|warm, subtle
dulux|Natural Hessian|Brilliant White|#E9E4D6|white|warm white
dulux|Polished Pebble|Dusted Clay|#C9C2B4|neutral|warm stone
dulux|Sea Urchin|Night Jewels|#3F5D63|blue|cool blue
dulux|Mint Madness|Mint|#AFC7B0|green|soft green
dulux|Terracotta Dream|Terracotta|#B76B51|red|warm red
crown|Soft Stone|Matt Emulsion|#D8D1C1|neutral|warm stone
crown|Horizon Blue|Matt Emulsion|#8DA8B8|blue|cool blue
crown|Pine Forest|Matt Emulsion|#53665A|green|green grey
crown|Mulberry|Matt Emulsion|#884E5E|red|warm red
crown|Golden Haze|Matt Emulsion|#D7BE73|yellow|warm yellow
crown|Porcelain|Matt Emulsion|#ECE8DD|white|warm white
johnstones|Slate Grey|Trade Matt|#777A78|grey|cool grey
johnstones|Cornflower|Trade Matt|#8CA1C3|blue|cool blue
johnstones|Woodland|Trade Matt|#66745C|green|green grey
johnstones|Chalk|Trade Matt|#F0ECDF|white|warm stone
johnstones|Russet|Trade Matt|#A85F45|red|warm red
johnstones|Honey|Trade Matt|#C6A56A|yellow|warm yellow
valspar|Silver Birch|V400|#D3D3CB|grey|green grey
valspar|Evening Tide|V401|#5B6B78|blue|cool blue
valspar|Sage Leaf|V402|#A0A48E|green|green grey
valspar|Warm Clay|V403|#B98D75|red|warm red
valspar|Soft Ivory|V404|#EEE8D8|white|warm yellow
valspar|Pale Primrose|V405|#DDD19A|yellow|warm yellow
`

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
const ALL_ROWS = [rows, LICK_ROWS, FARROW_BALL_ROWS, LITTLE_GREENE_ROWS].map(r => r.trim()).join('\n')

export const PAINTS = ALL_ROWS.split('\n').map((line) => {
  const [brand,name,code,hex,family,undertone,publishedLrv] = line.trim().split('|')
  const lab4 = rgbToLab(hex)
  const lrv = publishedLrv ? Number(publishedLrv) : Math.round(lab4[0] * 0.92)
  const isNeutral = lab4[3] < 12
  return {
    id: `${brand}-${name.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}`,
    brand, name, code, hex, family, lab:[lab4[0],lab4[1],lab4[2]], lrv,
    undertone: { family: undertone.includes('cool') ? 'cool-blue' : undertone.includes('green') ? 'green-grey' : undertone.includes('warm') ? 'warm-yellow' : 'true-neutral', strength: isNeutral ? 'subtle' : 'clear', relative: 'typical' },
    isNeutral, description: `${isNeutral ? 'neutral' : family} paint`, status:'current',
  }
})
