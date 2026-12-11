// Which colour family a paint belongs in, worked out from its CIELAB colour so every brand is
// sorted by the same rule. (The bands on paint websites disagree with each other, and some put
// purples under pink.) Brands that name their colours by family, like Lick's "Purple 03", keep
// the family in the name: the maker's own word wins.
//
// In CIELCh (L lightness, C chroma = strength, h hue angle):
//   dark      very deep colours of any hue
//   white     very light and nearly colourless
//   grey      nearly colourless
//   neutral   soft warm tints: creams, beiges, stones, greiges
//   otherwise by hue, even when muted (Hague Blue is a blue, Green Smoke a green):
//   red (and orange), yellow, green, blue, purple, and pink for light, soft reds and magentas

import { labToLch } from '../colour/engine.js'

const DARK_L = 22
const WHITE_L = 89, WHITE_C = 9
const GREY_C = 4.5      // below this a colour reads as grey whatever its tint
const SOFT_C = 11       // below this a warm tint is a neutral
const NEUTRAL_C = 24    // light yellowish beiges and stones up to this strength are neutrals too
const NEUTRAL_L = 55
const PINK_L = 55, PINK_C = 30 // light, soft reds are pinks (dusty rose, plaster pink)

const inRange = (h, from, to) => from <= to ? h >= from && h < to : h >= from || h < to

function byHue(L, C, h) {
  if (inRange(h, 345, 40)) return L >= PINK_L && C < PINK_C ? 'pink' : 'red'
  if (inRange(h, 40, 65)) return 'red'
  if (inRange(h, 65, 112)) return 'yellow'
  if (inRange(h, 112, 200)) return 'green'
  if (inRange(h, 200, 285)) return 'blue'
  if (inRange(h, 285, 320)) return 'purple'
  return L >= 62 ? 'pink' : 'purple'
}

/** The family of a CIELAB colour. */
export function familyOf(lab) {
  const [L, C, h] = labToLch(lab)
  if (L < DARK_L) return 'dark'
  if (L >= WHITE_L && C < WHITE_C) return 'white'
  if (C < GREY_C) return 'grey'
  if (inRange(h, 40, 105) && (C < SOFT_C || (C < NEUTRAL_C && L >= NEUTRAL_L && h >= 55))) return 'neutral'
  return byHue(L, C, h)
}

// Lick's names start with the family: "Purple 03", "Beige 01".
const NAMED = { beige: 'neutral', black: 'dark', blue: 'blue', green: 'green', grey: 'grey', pink: 'pink', purple: 'purple', red: 'red', white: 'white', yellow: 'yellow', orange: 'red', teal: 'green' }

/** A paint's family: the maker's own family word where the name starts with one (Lick), else from its colour. */
export function paintFamily({ brand, name, lab }) {
  const named = brand === 'lick' && NAMED[name.split(' ')[0].toLowerCase()]
  return named || familyOf(lab)
}
