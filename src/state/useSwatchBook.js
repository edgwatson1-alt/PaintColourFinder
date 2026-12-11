import { useEffect, useRef, useState } from 'react'
import { KEYS, OLD_FAVOURITES_KEY, readJSON, writeJSON } from '../data/storage.js'
import { PAINTS_BY_ID } from '../domain/paints/catalogue.js'
import { hasCard, normaliseBook, restoreCard, returnCard, takeCard } from '../domain/swatchBook/swatchBook.js'
import { flyCard } from '../ui/flyCard.js'

// The swatch book's cards. Colours saved with the old Save button move in as loose cards.
// navTarget is the header link that a taken card flies to.
export function useSwatchBook(notify) {
  const [book, setBook] = useState(() => normaliseBook(readJSON(KEYS.swatchBook, null), readJSON(OLD_FAVOURITES_KEY, [])))
  useEffect(() => { writeJSON(KEYS.swatchBook, book) }, [book])
  const navTarget = useRef(null)

  // Take a card of a paint, or put it back. fromEl is where the card flies from.
  const toggleCard = (paint, fromEl) => {
    const index = book.cards.findIndex(c => c.id === paint.id)
    if (index >= 0) {
      const card = book.cards[index]
      setBook(b => returnCard(b, paint.id))
      notify(`${paint.name} put back`, () => setBook(b => restoreCard(b, card, index)))
      return
    }
    setBook(b => takeCard(b, paint.id))
    flyCard(fromEl, paint.hex, navTarget.current)
    notify(`${paint.name} is in your swatch book`, () => setBook(b => returnCard(b, paint.id)))
  }

  return {
    book, setBook, navTarget, toggleCard,
    has: (id) => hasCard(book, id),
    // Cards whose paint still exists (a paint can leave the catalogue).
    count: book.cards.filter(c => PAINTS_BY_ID.has(c.id)).length,
  }
}
