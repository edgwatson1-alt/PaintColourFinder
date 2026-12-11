// A button that shows whether it's chosen, to sighted users (the active class) and screen readers (aria-pressed).
export function ToggleButton({ on, className = '', children, ...props }) {
  return <button aria-pressed={on} className={`${className}${on ? `${className ? ' ' : ''}active` : ''}`} {...props}>{children}</button>
}
