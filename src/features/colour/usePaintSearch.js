import { useMemo, useState } from 'react'
import { searchPaints } from '../../domain/paints/search.js'

// What the user has typed and chosen to narrow the colours, and the matching paints.
// Shared by the colour page and the colour wall. brandIds are the brands the paints come from.
export function usePaintSearch(paints, brandIds) {
  const [query, setQuery] = useState('')
  const [family, setFamily] = useState('all')
  const [sort, setSort] = useState('family')
  const results = useMemo(() => searchPaints(paints, { query, family, sort }), [paints, query, family, sort])
  return {
    query, setQuery, family, setFamily, sort, setSort, results,
    // Identifies this exact list, so paging starts again when it changes.
    listKey: `${query}|${family}|${sort}|${brandIds.join(',')}`,
    clear: () => { setQuery(''); setFamily('all') },
  }
}
