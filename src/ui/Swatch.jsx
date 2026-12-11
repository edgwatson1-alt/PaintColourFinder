import { ShadeSteps } from './ShadeSteps.jsx'

// A paint card in a grid: the colour, its name and brand, and what you can do with it.
export function Swatch({ paint, selected = false, onOpen, size = 'medium', onCompare, onTake, onShade, compareLabel = 'Compare', taken = false }) {
  if (!paint) return null
  const brand = paint.brandName || paint.brand
  return (
    <article className={`swatch swatch-${size}${selected ? ' selected' : ''}${taken ? ' taken' : ''}`}>
      {taken && <span className="taken-tag">In your swatch book</span>}
      <button className="swatch-colour" style={{ background: paint.hex }} onClick={() => onOpen?.(paint)} aria-label={`Details for ${paint.name}, ${brand}`} />
      <div className="swatch-caption">
        <strong title={paint.name}>{paint.name}</strong>
        <span>{brand} {paint.code}</span>
        {paint.undertone && <small>{paint.undertone.relative}, {paint.undertone.strength}</small>}
      </div>
      {onShade && <ShadeSteps paint={paint} onShade={dir => onShade(paint, dir)} />}
      <div className="swatch-actions">
        <button type="button" onClick={() => onOpen?.(paint)}>Details</button>
        <button type="button" onClick={() => onCompare?.(paint)}>{compareLabel}</button>
        <button type="button" className="take-card" aria-pressed={taken} aria-label={taken ? `Put back ${paint.name}` : `Take a card of ${paint.name}`}
          onClick={e => onTake?.(paint, e.currentTarget.closest('.swatch'))}>{taken ? 'Put back' : 'Take a card'}</button>
      </div>
    </article>
  )
}
