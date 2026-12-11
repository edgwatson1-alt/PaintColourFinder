import { COMPASS_POINTS, orientationName } from '../domain/room.js'

const SIZE = 180, CENTRE = SIZE / 2, RADIUS = 66
// Where a compass point sits, as an angle in radians with north at the top.
const angleOf = (point) => (COMPASS_POINTS.indexOf(point) * 45 - 90) * Math.PI / 180

// Interactive compass: tap a direction for the main window. Tapping the chosen one clears it.
export function Compass({ value, onChange }) {
  const needle = value && angleOf(value)
  return (
    <div className="compass-dial" role="radiogroup" aria-label="Which way the main window faces">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" focusable="false">
        <circle cx={CENTRE} cy={CENTRE} r={RADIUS + 18} className="dial-ring" />
        <circle cx={CENTRE} cy={CENTRE} r={RADIUS - 22} className="dial-inner" />
        {value && <line x1={CENTRE} y1={CENTRE} x2={CENTRE + Math.cos(needle) * (RADIUS - 6)} y2={CENTRE + Math.sin(needle) * (RADIUS - 6)} className="dial-needle" />}
        <circle cx={CENTRE} cy={CENTRE} r="5" className="dial-hub" />
      </svg>
      {COMPASS_POINTS.map(p => {
        const a = angleOf(p)
        return <button key={p} type="button" role="radio" aria-checked={value === p} aria-label={`${orientationName(p)}-facing`}
          className={`dial-point${value === p ? ' active' : ''}${p.length === 1 ? ' major' : ''}`}
          style={{ left: CENTRE + Math.cos(a) * RADIUS, top: CENTRE + Math.sin(a) * RADIUS }}
          onClick={() => onChange(value === p ? '' : p)}>{p}</button>
      })}
    </div>
  )
}
