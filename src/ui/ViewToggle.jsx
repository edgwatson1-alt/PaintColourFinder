// Switch between searching for a colour and browsing the fan deck.
export function ViewToggle({ view, setView }) {
  return (
    <div className="view-toggle" role="group" aria-label="How to browse colours">
      <button type="button" aria-pressed={view === 'search'} onClick={() => setView('search')}><span aria-hidden="true">⌕ </span>Search</button>
      <button type="button" aria-pressed={view === 'fan'} onClick={() => setView('fan')}><span aria-hidden="true">◔ </span>Fan deck</button>
    </div>
  )
}
