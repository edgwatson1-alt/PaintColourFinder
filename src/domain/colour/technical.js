// Technical colour values for a paint: the nearest Hex, RGB, CMYK and CIELAB equivalents.
// Paint is pigment, not light, so these describe how the colour shows on a screen (sRGB, D65).
// CMYK is the simple uncalibrated conversion; a printer's own colour profile will differ.

import { hexToLabExact, hexToRgb } from './engine.js'

const round = (v, places = 0) => {
  const n = Number(v.toFixed(places))
  return Object.is(n, -0) ? 0 : n
}

export function toCmyk([r, g, b]) {
  const [R, G, B] = [r, g, b].map(v => v / 255)
  const k = 1 - Math.max(R, G, B)
  if (k >= 1) return [0, 0, 0, 100]
  return [...[R, G, B].map(v => (1 - v - k) / (1 - k)), k].map(v => round(v * 100))
}

/** [{ label, value }] for Hex, RGB, CMYK and L*a*b*, ready to show and copy. */
export function technicalValues(paint) {
  const hex = paint.hex.toUpperCase()
  const rgb = hexToRgb(paint.hex)
  const [L, a, b] = hexToLabExact(paint.hex)
  return [
    { label: 'Hex', value: hex },
    { label: 'RGB', value: rgb.join(', ') },
    { label: 'CMYK', value: toCmyk(rgb).map(v => `${v}%`).join(', ') },
    { label: 'L*a*b*', value: [L, a, b].map(v => round(v, 1).toFixed(1)).join(', ') },
  ]
}

/** The whole card as plain text, for sharing. */
export function technicalText(paint, site) {
  const name = [paint.name, [paint.brandName || paint.brand, paint.code].filter(Boolean).join(' ')].filter(Boolean).join(' · ')
  return [name, ...technicalValues(paint).map(v => `${v.label}: ${v.value}`), `Screen values are indicative. ${site}`].join('\n')
}
