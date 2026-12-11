import { cx } from './cx.js'

// A pill that shows whether it's chosen, to sighted users and screen readers alike (aria-pressed).
export function ToggleButton({ on, className, children, ...props }) {
  return <button aria-pressed={on} className={cx('pill', className)} {...props}>{children}</button>
}
