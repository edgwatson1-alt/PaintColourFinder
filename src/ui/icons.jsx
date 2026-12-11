// Small inline SVG icons. Decorative only: the buttons that hold them carry the labels.

export function DragIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      {[6, 12, 18].flatMap(y => [9, 15].map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" />))}
    </svg>
  )
}

export function LockIcon({ locked }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d={locked ? 'M8 11V7a4 4 0 0 1 8 0v4' : 'M8 11V7a4 4 0 0 1 7.5-2'} />
    </svg>
  )
}

export function BinIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
    </svg>
  )
}

// The logo: a happy tester pot.
export function LogoIcon() {
  return (
    <svg className="logo-icon" width="30" height="30" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <g stroke="#2b2622" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <rect x="22" y="38" width="56" height="50" rx="13" fill="#f2b8a8" />
        <path d="M64 40 v14 a4 4 0 0 0 8 0 v-14" fill="#e0583e" />
        <rect x="17" y="24" width="66" height="18" rx="8" fill="#e0583e" />
        <path d="M40 70 q9 8 18 0" fill="none" />
      </g>
      <circle cx="40" cy="60" r="4" fill="#2b2622" /><circle cx="58" cy="60" r="4" fill="#2b2622" />
    </svg>
  )
}
