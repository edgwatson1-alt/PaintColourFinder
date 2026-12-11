// The fan deck: every paint sorted into cards laid out in a ring.
// Going round is hue (36 slices of 10°); going outwards is lightness (11 rings, deep inside to pale outside).
// Paints too grey to have a reliable hue go into 12 neutral cards in the middle, light to dark.
// Each card shows one representative paint and holds all the paints behind it.

export const SECTORS = 36
export const RINGS = 11
export const NEUTRAL_CARDS = 12
const NEUTRAL_CHROMA = 9
const L_MIN = 22, L_MAX = 96

export function lch(lab) {
  const [L, a, b] = lab
  let h = Math.atan2(b, a) * 180 / Math.PI
  if (h < 0) h += 360
  return [L, Math.hypot(a, b), h]
}

export const ringFor = (L) => Math.min(RINGS - 1, Math.max(0, Math.floor((L - L_MIN) / ((L_MAX - L_MIN) / RINGS))))
export const sectorFor = (h) => Math.floor(h / (360 / SECTORS)) % SECTORS

// The card's face: a fairly strong but typical paint from the group, not the most extreme one.
const representative = (paints) => [...paints].sort((x, y) => lch(y.lab)[1] - lch(x.lab)[1])[Math.floor(paints.length / 3)]

export function buildFanDeck(paints) {
  const groups = new Map()
  const neutrals = []
  for (const p of paints) {
    const [L, C, h] = lch(p.lab)
    if (C < NEUTRAL_CHROMA) { neutrals.push(p); continue }
    const key = `${sectorFor(h)}-${ringFor(L)}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(p)
  }
  const byLight = (x, y) => y.lab[0] - x.lab[0]
  const cards = [...groups].map(([key, list]) => {
    const [sector, ring] = key.split('-').map(Number)
    return { key, sector, ring, paints: list.sort(byLight), rep: representative(list) }
  }).sort((x, y) => x.sector - y.sector || x.ring - y.ring)

  // Neutral cards: equal shares of the neutrals, from lightest to darkest.
  neutrals.sort(byLight)
  const neutralCards = []
  const n = Math.min(NEUTRAL_CARDS, neutrals.length)
  for (let i = 0; i < n; i++) {
    const list = neutrals.slice(Math.floor(i * neutrals.length / n), Math.floor((i + 1) * neutrals.length / n))
    neutralCards.push({ key: `n-${i}`, index: i, paints: list, rep: list[Math.floor(list.length / 2)] })
  }
  return { cards, neutralCards }
}

export const cardHolding = (deck, paintId) =>
  [...deck.neutralCards, ...deck.cards].find(c => c.paints.some(p => p.id === paintId)) || null

const HUES = [[15, 'pink'], [45, 'red'], [70, 'orange'], [100, 'yellow'], [135, 'yellow-green'], [170, 'green'], [215, 'teal'], [265, 'blue'], [300, 'violet'], [340, 'purple'], [361, 'pink']]
const SHADES = ['deep', 'deep', 'dark', 'dark', 'mid', 'mid', 'mid-light', 'light', 'light', 'pale', 'pale']

// A plain-language name for a card, for screen readers and the "paints like this" heading.
export function describeCard(card) {
  if (card.index !== undefined) return `${['very light', 'light', 'light', 'pale', 'soft', 'mid', 'mid', 'mid', 'dark', 'dark', 'deep', 'deep'][card.index] || 'mid'} neutrals`
  const mid = card.sector * (360 / SECTORS) + 5
  const hue = HUES.find(([max]) => mid < max)[1]
  return `${SHADES[card.ring]} ${hue}s`
}
