// A small copy of a paint chip flies from where it was taken to the "Swatch book" link,
// like slipping a sample card into your pocket. Skipped when reduced motion is on.
export function flyCard(fromEl, hex, toEl) {
  if (!fromEl || !toEl || typeof document === 'undefined') return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const from = fromEl.getBoundingClientRect(), to = toEl.getBoundingClientRect()
  if (!from.width || !to.width) return
  const card = document.createElement('div')
  card.className = 'flying-card'
  card.setAttribute('aria-hidden', 'true')
  card.style.background = hex
  const w = 56, h = 72
  Object.assign(card.style, { left: `${from.left + from.width / 2 - w / 2}px`, top: `${from.top + from.height / 2 - h / 2}px`, width: `${w}px`, height: `${h}px` })
  document.body.appendChild(card)
  const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2)
  const anim = card.animate?.([
    { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) rotate(-12deg) scale(0.8)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${dx}px, ${dy}px) rotate(-20deg) scale(0.3)`, opacity: 0.2 },
  ], { duration: 650, easing: 'cubic-bezier(.45,.05,.4,1)' })
  const done = () => { card.remove(); toEl.classList.remove('bump'); void toEl.offsetWidth; toEl.classList.add('bump') }
  if (anim) anim.onfinish = done
  else done()
}
