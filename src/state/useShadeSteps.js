import { useRef } from 'react'
import { stepShade } from '../domain/colour/shades.js'

// Shade lighter and darker, remembering the strips walked so far (see domain/colour/shades.js),
// so going back and forward always shows the same colours.
// Returns shadeOf(paint, dir, skip?): the next paint along, or null at the end.
export function useShadeSteps(paints) {
  const strips = useRef([])
  return (paint, dir, skip = []) => {
    const { strips: kept, next } = stepShade(strips.current, paints, paint, dir, skip)
    strips.current = kept
    return next
  }
}
