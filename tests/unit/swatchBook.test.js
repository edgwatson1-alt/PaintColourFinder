import { describe, expect, test } from 'vitest'
import {
  movePile,
  EMPTY_BOOK, DEFAULT_PILES, normaliseBook, takeCard, returnCard, restoreCard, moveCard, moveCardTo,
  setCardPile, addPile, renamePile, deletePile, hasCard, cardsInPile,
} from '../../src/domain/swatchBook/swatchBook.js'

const ids = book => book.cards.map(c => c.id)

describe('swatch book', () => {
  test('old saved colours become loose cards, once each', () => {
    const book = normaliseBook(null, ['a', 'b', 'a', 7])
    expect(book).toEqual({ cards: [{ id: 'a', pile: null }, { id: 'b', pile: null }], piles: [] })
  })

  test('a stored book wins over old saved colours and drops broken entries', () => {
    const stored = { cards: [{ id: 'x', pile: 'p1' }, { id: 'y', pile: 'gone' }, null, { id: 'x' }], piles: [{ id: 'p1', name: 'Bedroom' }, { id: 2 }] }
    expect(normaliseBook(stored, ['a'])).toEqual({ cards: [{ id: 'x', pile: 'p1' }, { id: 'y', pile: null }], piles: [{ id: 'p1', name: 'Bedroom' }] })
  })

  test('a new or empty book starts with Kitchen and Master bedroom piles', () => {
    expect(normaliseBook('nonsense')).toEqual({ cards: [], piles: DEFAULT_PILES })
    expect(normaliseBook(EMPTY_BOOK).piles.map(p => p.name)).toEqual(['Kitchen', 'Master bedroom'])
    expect(normaliseBook({ cards: [{ id: 'a' }], piles: [] }).piles).toEqual([])
  })

  test('take, return and restore a card', () => {
    let book = takeCard(takeCard(takeCard(EMPTY_BOOK, 'a'), 'b'), 'a')
    expect(ids(book)).toEqual(['a', 'b'])
    expect(hasCard(book, 'b')).toBe(true)
    const card = book.cards[0]
    book = returnCard(book, 'a')
    expect(ids(book)).toEqual(['b'])
    expect(ids(restoreCard(book, card, 0))).toEqual(['a', 'b'])
  })

  test('move up and down stays within a pile', () => {
    let { book, pile } = addPile(EMPTY_BOOK, ' Bedroom ')
    expect(pile.name).toBe('Bedroom')
    book = ['a', 'b', 'c'].reduce((b, id) => takeCard(b, id), book)
    book = setCardPile(book, 'b', pile.id)
    expect(cardsInPile(book, null).map(c => c.id)).toEqual(['a', 'c'])
    book = moveCard(book, 'c', -1)
    expect(cardsInPile(book, null).map(c => c.id)).toEqual(['c', 'a'])
    expect(moveCard(book, 'b', 1)).toBe(book) // only card in its pile
    expect(moveCard(book, 'c', -1)).toBe(book) // already first
  })

  test('dragging onto another card takes its place and its pile', () => {
    let { book, pile } = addPile(EMPTY_BOOK, 'Kitchen')
    book = ['a', 'b', 'c'].reduce((b, id) => takeCard(b, id), book)
    book = setCardPile(book, 'c', pile.id)
    book = moveCardTo(book, 'a', 'c')
    expect(book.cards.find(c => c.id === 'a').pile).toBe(pile.id)
    expect(cardsInPile(book, pile.id).map(c => c.id)).toEqual(['c', 'a']) // dragged forwards, so it lands after the target
  })

  test('rename and delete piles; deleting keeps the cards loose', () => {
    let { book, pile } = addPile(EMPTY_BOOK, 'Hall')
    expect(addPile(book, '   ').pile).toBeNull()
    book = renamePile(book, pile.id, 'Landing')
    expect(book.piles[0].name).toBe('Landing')
    expect(renamePile(book, pile.id, '  ')).toBe(book)
    book = setCardPile(takeCard(book, 'a'), 'a', pile.id)
    book = deletePile(book, pile.id)
    expect(book).toEqual({ piles: [], cards: [{ id: 'a', pile: null }] })
  })
})

describe("today's colour", async () => {
  const { todaysColour } = await import('../../src/domain/swatchBook/todaysColour.js')
  const { PAINTS } = await import('../../src/data/paints.js')
  const chroma = (p) => Math.hypot(p.lab[1], p.lab[2])
  const days = Array.from({ length: 120 }, (_, d) => new Date(2026, 0, 1 + d))
  test('is the same all day, the same every time, and changes between days', () => {
    const morning = todaysColour(PAINTS, new Date(2026, 11, 11, 8))
    expect(todaysColour(PAINTS, new Date(2026, 11, 11, 22))).toBe(morning)
    expect(todaysColour([...PAINTS].reverse(), new Date(2026, 11, 11, 12))).toBe(morning)
    const week = Array.from({ length: 7 }, (_, d) => todaysColour(PAINTS, new Date(2026, 11, 11 + d)).id)
    expect(new Set(week).size).toBeGreaterThan(4)
  })
  test('is never a neutral, white or grey', () => {
    for (const d of days) {
      const p = todaysColour(PAINTS, d)
      expect(['white', 'neutral', 'grey']).not.toContain(p.family)
      expect(chroma(p)).toBeGreaterThanOrEqual(20)
    }
  })
  test('leans towards strong colours', () => {
    const picks = days.map(d => chroma(todaysColour(PAINTS, d)))
    const eligible = PAINTS.filter(p => !['white', 'neutral', 'grey'].includes(p.family) && chroma(p) >= 20).map(chroma)
    const mean = (a) => a.reduce((t, v) => t + v, 0) / a.length
    expect(mean(picks)).toBeGreaterThan(mean(eligible))
  })
  test('copes with an empty list', () => {
    expect(todaysColour([])).toBeNull()
  })
})

describe('moving piles', () => {
  const book = { cards: [], piles: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }] }
  const names = (b) => b.piles.map(p => p.name).join('')
  test('one place up or down, and not past the ends', () => {
    expect(names(movePile(book, 'a', 1))).toBe('BAC')
    expect(names(movePile(book, 'c', -1))).toBe('ACB')
    expect(movePile(book, 'a', -1)).toBe(book)
    expect(movePile(book, 'c', 1)).toBe(book)
  })
})

describe('sharing from Swatches', async () => {
  const { pileToShare, savedSchemeToShare, MAX_SHARED_COLOURS } = await import('../../src/domain/swatchBook/sharing.js')
  const paint = (i) => ({ name: `Colour ${i}`, brandName: 'Farrow & Ball', code: `No. ${i}`, hex: '#123456' })

  test('a pile shares every card, with its brand and number', () => {
    const shared = pileToShare('Living room', [paint(1), paint(2)])
    expect(shared.title).toBe('Living room')
    expect(shared.subtitle).toBe('2 colours')
    expect(shared.rows[0]).toEqual({ role: 'Farrow & Ball', name: 'Colour 1', detail: 'No. 1', hex: '#123456' })
  })

  test('a big pile shares its first cards and says so', () => {
    const shared = pileToShare('Hall', Array.from({ length: 20 }, (_, i) => paint(i)))
    expect(shared.rows).toHaveLength(MAX_SHARED_COLOURS)
    expect(shared.subtitle).toBe(`The first ${MAX_SHARED_COLOURS} of 20 colours`)
  })

  test('a saved scheme shares each colour with its place in the room', () => {
    const shared = savedSchemeToShare({ name: 'Kitchen', roomType: 'Kitchen', sections: [{ role: 'Walls 60%', name: 'Sap Green', hex: '#7c8b6a' }] })
    expect(shared).toEqual({ title: 'Kitchen', subtitle: 'Kitchen · 1 colour', rows: [{ role: 'Walls 60%', name: 'Sap Green', detail: '', hex: '#7c8b6a' }] })
  })
})
