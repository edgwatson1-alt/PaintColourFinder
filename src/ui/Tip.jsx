// A one-off tip shown on first use. It points at what comes after it (arrow on the left or right).
export function Tip({ children, onDone, arrow = 'left' }) {
  return (
    <div className={`first-tip arrow-${arrow}`} role="note" aria-label="Tip">
      <p><strong>Tip:</strong> {children}</p>
      <button type="button" onClick={onDone}>Got it</button>
    </div>
  )
}
