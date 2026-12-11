import { describe, expect, test } from 'vitest'
import {
  EMPTY_BOOK, normaliseBook, takeCard, returnCard, restoreCard, moveCard, moveCardTo,
  setCardPile, addPile, renamePile, deletePile, hasCard, cardsInPile,
} from '../../src/collection/swatchBook.js'

const ids = book => book.cards.map(c => c.id)

describe('swatch book', () => {
  test('old saved colours become loose cards, once each', () => {
    const book = normaliseBook(null, ['a', 'b', 'a', 7])
    expect(book).toEqual({ cards: [{ id: 'a', pile: null }, { id: 'b', pile: null }], piles: [] })
  })

  test('a stored book wins over old saved colours and drops broken entries', () => {
    const stored = { cards: [{ id: 'x', pile: 'p1' }, { id: 'y', pile: 'gone' }, null, { id: 'x' }], piles: [{ id: 'p1', name: 'Bedroom' }, { id: 2 }] }
    expect(normaliseBook(stored, ['a'])).toEqual({ cards: [{ id: 'x', pile: 'p1' }, { id: 'y', pile: null }], piles: [{ id: 'p1', name: 'Bedroom' }] })
    expect(normaliseBook('nonsense')).toEqual(EMPTY_BOOK)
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
  const { todaysColour } = await import('../../src/collection/todaysColour.js')
  const paints = Array.from({ length: 50 }, (_, i) => ({ id: `p${i}` }))
  test('is the same all day and changes between days', () => {
    const morning = todaysColour(paints, new Date(2026, 11, 11, 8))
    expect(todaysColour(paints, new Date(2026, 11, 11, 22))).toBe(morning)
    const week = Array.from({ length: 7 }, (_, d) => todaysColour(paints, new Date(2026, 11, 11 + d)).id)
    expect(new Set(week).size).toBeGreaterThan(4)
  })
  test('copes with an empty list', () => {
    expect(todaysColour([])).toBeNull()
  })
})
