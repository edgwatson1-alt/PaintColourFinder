// Today's colour: one strong colour a day, the same for everyone (see domain/swatchBook/todaysColour.js).
export function TodaysColour({ paint, taken, onOpen, onTake, onStart }) {
  return (
    <aside className="todays-colour" aria-label="Today's colour">
      <button className="todays-chip" style={{ background: paint.hex }} onClick={() => onOpen(paint)} aria-label={`Details for ${paint.name}, ${paint.brandName}`} />
      <div className="todays-text"><span className="todays-sign">Today's colour</span><strong>{paint.name}</strong><small>{paint.brandName} {paint.code}</small></div>
      <div className="todays-actions">
        <button className="take-card" aria-pressed={taken} onClick={e => onTake(paint, e.currentTarget.closest('.todays-colour')?.querySelector('.todays-chip'))}>{taken ? 'Put back' : 'Take a card'}</button>
        <button onClick={() => onStart(paint)}>Start a scheme</button>
      </div>
    </aside>
  )
}
