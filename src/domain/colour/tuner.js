// The colour tuner: from a paint, turn one dial a click and land on the next real paint that way.
//   light    lighter (dir 1) or darker (dir -1): the shade strip, see shades.js
//   warmth   warmer (1) or cooler (-1): towards yellow and red, or towards blue and green
//   strength stronger (1) or softer (-1): more or less colourful at the same lightness
//
// For warmth and strength the dial aims at a target a few CIELAB units along, then picks the
// paint closest to it (ΔE00) that really did move the right way, and isn't a big jump.

import { deltaE00, labToLch, lchToLab } from './engine.js'
import { nextShade } from './shades.js'

const STEP = 6        // how far one click aims, in Lab units
const MIN_MOVE = 1    // the paint must move at least this far along the dial...
const MAX_JUMP = 14   // ...and land no further than this (ΔE00) from where it started
const SAME_BRAND = 0.8 // a small preference for staying in the same brand

// Yellow (+b) and red (+a) read warm; blue (−b) and green (−a) read cool.
const warmth = ([, a, b]) => b + 0.5 * a
const chroma = ([, a, b]) => Math.hypot(a, b)

const AXES = {
  warmth: {
    target: ([L, a, b], dir) => [L, a + dir * STEP * 0.45, b + dir * STEP * 0.9],
    measure: warmth,
  },
  strength: {
    target: (lab, dir) => { const [L, C, h] = labToLch(lab); return lchToLab([L, Math.max(0, C + dir * STEP), h]) },
    measure: chroma,
  },
}

function stepAlong(paints, paint, axis, dir) {
  const { target, measure } = AXES[axis]
  const aim = target(paint.lab, dir), start = measure(paint.lab)
  let best = null, bestCost = Infinity
  for (const p of paints) {
    if (p.id === paint.id || !p.lab) continue
    if ((measure(p.lab) - start) * dir < MIN_MOVE) continue
    if (deltaE00(paint.lab, p.lab) > MAX_JUMP) continue
    const cost = deltaE00(aim, p.lab) - (p.brand === paint.brand ? SAME_BRAND : 0)
    if (cost < bestCost || (cost === bestCost && String(p.id) < String(best.id))) { best = p; bestCost = cost }
  }
  return best
}

/** The next paint one click along axis ('light' | 'warmth' | 'strength') in direction dir (1 or -1), or null. */
export function tune(paints, paint, axis, dir) {
  if (!paint?.lab) return null
  return axis === 'light' ? nextShade(paints, paint, dir) : stepAlong(paints, paint, axis, dir)
}

// Words for each end of each dial.
export const DIALS = {
  light: { up: 'Lighter', down: 'Darker' },
  warmth: { up: 'Warmer', down: 'Cooler' },
  strength: { up: 'Stronger', down: 'Softer' },
}
