import { useState } from 'react'

export const PAGE_SIZE = 120

// Long lists show a page at a time. listKey identifies the list (its search and filters):
// when it changes, the list goes back to its first page.
export function usePaged(listKey, pageSize = PAGE_SIZE) {
  const [shown, setShown] = useState({ key: '', n: pageSize })
  const limit = shown.key === listKey ? shown.n : pageSize
  return { limit, showMore: () => setShown({ key: listKey, n: limit + pageSize }) }
}
