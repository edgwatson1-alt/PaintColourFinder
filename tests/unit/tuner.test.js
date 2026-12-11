import { describe, expect, test } from 'vitest'
import { tune } from '../../src/domain/colour/tuner.js'
import { deltaE00 } from '../../src/domain/colour/engine.js'
import { PAINTS } from '../../src/data/paints.js'

const warmth = ([, a, b]) => b + 0.5 * a
const chroma = ([, a, b]) => Math.hypot(a, b)
const sample = PAINTS.filter((_, i) => i % 97 === 0)

describe('colour tuner', () => {
  test('lighter and darker follow the shade strip', () => {
    const hague = PAINTS.find(p => p.id === 'farrow-ball-hague-blue')
    expect(tune(PAINTS, hague, 'light', 1).lab[0]).toBeGreaterThan(hague.lab[0])
  })

  test('warmer and cooler really move warmer or cooler, in small steps', () => {
    for (const p of sample) for (const dir of [1, -1]) {
      const next = tune(PAINTS, p, 'warmth', dir)
      if (!next) continue
      expect((warmth(next.lab) - warmth(p.lab)) * dir).toBeGreaterThanOrEqual(1)
      expect(deltaE00(p.lab, next.lab)).toBeLessThanOrEqual(14)
    }
  })

  test('stronger and softer change how colourful it is', () => {
    for (const p of sample) for (const dir of [1, -1]) {
      const next = tune(PAINTS, p, 'strength', dir)
      if (next) expect((chroma(next.lab) - chroma(p.lab)) * dir).toBeGreaterThanOrEqual(1)
    }
  })

  test('most paints can turn every dial both ways', () => {
    const turns = sample.flatMap(p => ['warmth', 'strength'].flatMap(axis => [1, -1].map(dir => tune(PAINTS, p, axis, dir))))
    expect(turns.filter(Boolean).length / turns.length).toBeGreaterThan(0.8)
  })
})

describe('colour cross', async () => {
  const { neighbour, linkMove } = await import('../../src/domain/colour/tuner.js')
  const hague = PAINTS.find(p => p.id === 'farrow-ball-hague-blue')

  test('every move can be undone by the opposite move', () => {
    for (const [axis, dir] of [['light', 1], ['warmth', 1], ['strength', -1]]) {
      const to = neighbour(new Map(), PAINTS, hague, axis, dir)
      const links = linkMove(new Map(), hague, to, axis, dir)
      expect(neighbour(links, PAINTS, to, axis, -dir)).toBe(hague)
      expect(neighbour(links, PAINTS, hague, axis, dir)).toBe(to)
    }
  })
})
