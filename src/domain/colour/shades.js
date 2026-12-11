// Shade stepping: from a paint, find the next lighter or darker paint that still reads as
// "the same colour, one shade along" — like moving one card up or down a paint-shop colour strip.
//
// How it works, in CIELAB (L* = lightness, a*/b* = colour):
//  1. Only paints that are lighter (or darker) by a visible amount are candidates: at least
//     MIN_STEP and at most MAX_STEP L* units away. Real strips step roughly 5–8 L* per card.
//  2. The colour must stay the same. For colourful paints the hue may drift at most MAX_HUE
//     degrees, and the cost uses CIE ΔH (hue difference scaled by chroma), so a small hue shift
//     in a muted colour costs little while the same shift in a strong colour costs more.
//     Neutrals (chroma under NEUTRAL) only step to other neutrals, compared by their tint.
//  3. Chroma naturally changes along a strip (paler shades are softer), so chroma differences
//     cost less than hue differences.
//  4. Each candidate's cost also prefers a step close to IDEAL_STEP, so the next card is
//     neither a near-duplicate nor a big jump, and gives a small bonus for the same brand.
//  5. The cheapest candidate wins. If nothing fits, the limits are relaxed once before giving up.

const MIN_STEP = 1.5
const MAX_STEP = 30
const IDEAL_STEP = 6
const MAX_HUE = 35
const NEUTRAL = 8

const chroma = ([, a, b]) => Math.hypot(a, b)
const hueOf = ([, a, b]) => (Math.atan2(b, a) * 180 / Math.PI + 360) % 360
const hueGap = (h1, h2) => { const d = Math.abs(h1 - h2) % 360; return d > 180 ? 360 - d : d }

function costs(paint, candidate, dir, { maxStep, maxHue }) {
  const [L, a, b] = paint.lab
  const [L2, a2, b2] = candidate.lab
  const step = (L2 - L) * dir
  if (step < MIN_STEP || step > maxStep) return null
  const C = chroma(paint.lab), C2 = chroma(candidate.lab)
  let colourCost
  if (C < NEUTRAL) {
    if (C2 >= NEUTRAL * 1.5) return null
    colourCost = Math.hypot(a2 - a, b2 - b) * 1.2
  } else {
    if (C2 < NEUTRAL / 2) return null
    const dh = hueGap(hueOf(paint.lab), hueOf(candidate.lab))
    if (dh > maxHue) return null
    const deltaH = 2 * Math.sqrt(C * C2) * Math.sin((dh * Math.PI / 180) / 2)
    colourCost = deltaH + Math.abs(C2 - C) * 0.4
  }
  const stepCost = Math.abs(step - IDEAL_STEP) * 0.5
  const brandBonus = candidate.brand === paint.brand ? -1.5 : 0
  return colourCost + stepCost + brandBonus
}

/** The next lighter (dir = 1) or darker (dir = -1) shade of paint among paints, or null. */
export function nextShade(paints, paint, dir) {
  if (!paint?.lab) return null
  for (const limits of [{ maxStep: MAX_STEP, maxHue: MAX_HUE }, { maxStep: 50, maxHue: 60 }]) {
    let best = null, bestCost = Infinity
    for (const p of paints) {
      if (p.id === paint.id || !p.lab) continue
      const cost = costs(paint, p, dir, limits)
      if (cost !== null && (cost < bestCost || (cost === bestCost && String(p.id) < String(best.id)))) { best = p; bestCost = cost }
    }
    if (best) return best
  }
  return null
}


// --- Shade strips: lighter and darker that always come back to the same colours ---
// nextShade(lighter) then nextShade(darker) need not return where you started. A strip fixes
// the order once, like a printed colour strip: darkest first, the starting paint, then lighter.

const REACH = 10 // shades each way
const REMEMBER = 12 // strips kept, so a scheme's colours each keep their own

/** The strip of shades around paint: [darker…, paint, …lighter]. */
export function shadeStrip(paints, paint, reach = REACH) {
  const walk = (dir) => {
    const out = []
    for (let p = paint, i = 0; i < reach; i++) {
      p = nextShade(paints, p, dir)
      if (!p) break
      out.push(p)
    }
    return out
  }
  return [...walk(-1).reverse(), paint, ...walk(1)]
}

/**
 * One step lighter (dir 1) or darker (dir -1) along the strip paint belongs to.
 * strips: strips already walked, newest first; a paint on one of them stays on it.
 * skip: ids to step over (paints used elsewhere in a scheme).
 * Returns { strips, next }; next is null at the end of the strip.
 */
export function stepShade(strips, paints, paint, dir, skip = []) {
  const strip = strips.find(s => s.some(p => p.id === paint.id)) ?? shadeStrip(paints, paint)
  let i = strip.findIndex(p => p.id === paint.id) + dir
  while (strip[i] && skip.includes(strip[i].id)) i += dir
  return { strips: [strip, ...strips.filter(s => s !== strip)].slice(0, REMEMBER), next: strip[i] ?? null }
}
