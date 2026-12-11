import { describe, expect, test } from 'vitest'
import { PAINTS } from '../../src/data/paints.js'
import { buildFanDeck, cardHolding, describeCard, lch, RINGS, SECTORS } from '../../src/domain/colour/fanDeck.js'

describe('fan deck', () => {
  const deck = buildFanDeck(PAINTS)

  test('every paint is behind exactly one card', () => {
    const ids = [...deck.neutralCards, ...deck.cards].flatMap(c => c.paints.map(p => p.id))
    expect(ids).toHaveLength(PAINTS.length)
    expect(new Set(ids).size).toBe(PAINTS.length)
  })

  test('cards sit inside the 36 slices and 11 rings, with up to 12 neutral cards', () => {
    for (const c of deck.cards) {
      expect(c.sector).toBeGreaterThanOrEqual(0); expect(c.sector).toBeLessThan(SECTORS)
      expect(c.ring).toBeGreaterThanOrEqual(0); expect(c.ring).toBeLessThan(RINGS)
      expect(c.paints).toContain(c.rep)
    }
    expect(deck.neutralCards).toHaveLength(12)
    expect(deck.cards.length).toBeGreaterThan(150)
  })

  test('neutral cards run light to dark and hold only low-chroma paints', () => {
    const L = deck.neutralCards.map(c => c.rep.lab[0])
    expect([...L].sort((a, b) => b - a)).toEqual(L)
    for (const c of deck.neutralCards) for (const p of c.paints) expect(lch(p.lab)[1]).toBeLessThan(9)
  })

  test('finds the card holding a paint and names cards in plain words', () => {
    // Hague Blue is muted enough to sit with the neutrals.
    expect(deck.neutralCards).toContain(cardHolding(deck, 'farrow-ball-hague-blue'))
    const card = deck.cards[Math.floor(deck.cards.length / 2)]
    expect(cardHolding(deck, card.paints[0].id)).toBe(card)
    for (const c of deck.cards) expect(describeCard(c)).toMatch(/^(deep|dark|mid|mid-light|light|pale) (pink|red|orange|yellow|yellow-green|green|teal|blue|violet|purple)s$/)
    expect(describeCard(deck.neutralCards[0])).toMatch(/neutrals$/)
    expect(cardHolding(deck, 'nope')).toBeNull()
  })
})
