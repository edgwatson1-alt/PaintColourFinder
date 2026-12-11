// "− Shade darker" and "+ Shade lighter". onShade(dir) is called with -1 (darker) or 1 (lighter).
// With a paint, each button names it for screen readers ("Shade darker than Hague Blue").
export function ShadeSteps({ paint, onShade, className = 'shade-steps', groupLabel }) {
  const label = (word) => paint ? `Shade ${word} than ${paint.name}` : undefined
  return (
    <div className={className} role="group" aria-label={groupLabel ?? `Shades of ${paint.name}`}>
      <button type="button" onClick={() => onShade(-1)} aria-label={label('darker')}><b aria-hidden="true">−</b> Shade darker</button>
      <button type="button" onClick={() => onShade(1)} aria-label={label('lighter')}><b aria-hidden="true">+</b> Shade lighter</button>
    </div>
  )
}
