// The swatch book: paint cards the user has taken, optionally grouped into piles.
// Pure functions over a plain object so the UI can keep it in state and save it as JSON.
//   { cards: [{ id: paintId, pile: pileId | null }], piles: [{ id, name }] }

export const EMPTY_BOOK = { cards: [], piles: [] }

// A new or empty book starts with these piles, ready to fill.
export const DEFAULT_PILES = [{ id: 'kitchen', name: 'Kitchen' }, { id: 'master-bedroom', name: 'Master bedroom' }]

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

// Accepts whatever was stored (or nothing) and returns a valid book.
// Colours saved with the old Save button (pc-favourites, a list of paint ids) become loose cards.
export function normaliseBook(stored, oldFavourites = []) {
  const valid = stored && Array.isArray(stored.cards) && Array.isArray(stored.piles)
  const piles = valid ? stored.piles.filter(p => p && typeof p.id === 'string' && typeof p.name === 'string') : []
  const pileIds = new Set(piles.map(p => p.id))
  const cards = []
  const seen = new Set()
  const add = (id, pile) => { if (typeof id === 'string' && !seen.has(id)) { seen.add(id); cards.push({ id, pile: pileIds.has(pile) ? pile : null }) } }
  if (valid) for (const c of stored.cards) add(c?.id, c?.pile)
  if (!valid) for (const id of Array.isArray(oldFavourites) ? oldFavourites : []) add(id, null)
  if (!cards.length && !piles.length) return { cards, piles: DEFAULT_PILES }
  return { cards, piles }
}

export const hasCard = (book, id) => book.cards.some(c => c.id === id)

export const takeCard = (book, id, pile = null) =>
  hasCard(book, id) ? book : { ...book, cards: [...book.cards, { id, pile }] }

export const returnCard = (book, id) => ({ ...book, cards: book.cards.filter(c => c.id !== id) })

// Put a card back exactly where it was (used by Undo).
export const restoreCard = (book, card, index) => {
  if (hasCard(book, card.id)) return book
  const cards = [...book.cards]
  cards.splice(Math.min(Math.max(index, 0), cards.length), 0, card)
  return { ...book, cards }
}

export const cardsInPile = (book, pile) => book.cards.filter(c => c.pile === pile)

// Move a card one place up or down within its own pile (or within the loose cards).
export function moveCard(book, id, delta) {
  const card = book.cards.find(c => c.id === id)
  if (!card) return book
  const group = cardsInPile(book, card.pile)
  const i = group.indexOf(card), j = i + delta
  if (j < 0 || j >= group.length) return book
  return swapPositions(book, card, group[j])
}

// Drag and drop: move a card to where another card is, taking on that card's pile.
export function moveCardTo(book, id, targetId) {
  if (id === targetId) return book
  const from = book.cards.findIndex(c => c.id === id), to = book.cards.findIndex(c => c.id === targetId)
  if (from < 0 || to < 0) return book
  const cards = [...book.cards]
  const [card] = cards.splice(from, 1)
  cards.splice(to, 0, { ...card, pile: book.cards[to].pile })
  return { ...book, cards }
}

function swapPositions(book, a, b) {
  const cards = [...book.cards]
  const i = cards.indexOf(a), j = cards.indexOf(b)
  cards[i] = b; cards[j] = a
  return { ...book, cards }
}

export const setCardPile = (book, id, pile) => {
  const card = book.cards.find(c => c.id === id)
  if (!card || card.pile === pile) return book
  // Moving to a new pile puts the card at the end of that pile.
  return { ...book, cards: [...book.cards.filter(c => c !== card), { ...card, pile }] }
}

export function addPile(book, name) {
  const clean = name.trim()
  if (!clean) return { book, pile: null }
  const pile = { id: newId(), name: clean }
  return { book: { ...book, piles: [...book.piles, pile] }, pile }
}

export const renamePile = (book, id, name) => {
  const clean = name.trim()
  return clean ? { ...book, piles: book.piles.map(p => p.id === id ? { ...p, name: clean } : p) } : book
}

// Deleting a pile keeps its cards: they go back to the loose cards.
export const deletePile = (book, id) => ({
  piles: book.piles.filter(p => p.id !== id),
  cards: book.cards.map(c => c.pile === id ? { ...c, pile: null } : c),
})

// Scheme roles filled, in order, when laying out a scheme from chosen cards.
export const LAYOUT_ROLES = ['main', 'secondary', 'accent', 'trim', 'textile']

// Move a pile one place up (-1) or down (1) in the list of piles.
export function movePile(book, id, delta) {
  const from = book.piles.findIndex(p => p.id === id)
  const to = from + delta
  if (from < 0 || to < 0 || to >= book.piles.length) return book
  const piles = [...book.piles]
  piles.splice(to, 0, piles.splice(from, 1)[0])
  return { ...book, piles }
}
