import { describe, test, expect } from 'vitest'
import { nextShade } from '../../src/domain/colour/shades.js'
import { PAINTS } from '../../src/data/paints.js'

const lch = (p) => { const [L, a, b] = p.lab; return { L, C: Math.hypot(a, b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 } }
const gap = (h1, h2) => { const d = Math.abs(h1 - h2) % 360; return d > 180 ? 360 - d : d }

describe('shade stepping', () => {
  const hague = PAINTS.find(p => p.id === 'farrow-ball-hague-blue')

  test('lighter is lighter and darker is darker', () => {
    const up = nextShade(PAINTS, hague, 1), down = nextShade(PAINTS, hague, -1)
    expect(up.lab[0]).toBeGreaterThan(hague.lab[0])
    if (down) expect(down.lab[0]).toBeLessThan(hague.lab[0])
  })

  test('colourful paints keep their hue, within 35 degrees, on the first pass', () => {
    const colourful = PAINTS.filter(p => lch(p).C > 20).slice(0, 60)
    for (const p of colourful) {
      for (const dir of [1, -1]) {
        const next = nextShade(PAINTS, p, dir)
        if (!next || Math.abs(next.lab[0] - p.lab[0]) > 30) continue
        expect(gap(lch(p).h, lch(next).h)).toBeLessThanOrEqual(35)
      }
    }
  })

  test('neutrals step to neutrals', () => {
    const neutral = PAINTS.find(p => lch(p).C < 3 && p.lab[0] > 40 && p.lab[0] < 80)
    const next = nextShade(PAINTS, neutral, 1)
    expect(lch(next).C).toBeLessThan(12)
  })

  test('walking lighter always ends, and never repeats', () => {
    let p = PAINTS.find(x => x.lab[0] < 30), seen = new Set()
    while (p) { expect(seen.has(p.id)).toBe(false); seen.add(p.id); p = nextShade(PAINTS, p, 1) }
    expect(seen.size).toBeGreaterThan(2)
  })

  test('returns null at the very end of the range', () => {
    const lightest = [...PAINTS].sort((a, b) => b.lab[0] - a.lab[0])[0]
    expect(nextShade(PAINTS, lightest, 1)).toBeNull()
  })
})

describe('shade strips', async () => {
  const { shadeStrip, stepShade } = await import('../../src/domain/colour/shades.js')
  const hague = PAINTS.find(p => p.id === 'farrow-ball-hague-blue')

  test('a strip runs dark to light through the starting paint', () => {
    const strip = shadeStrip(PAINTS, hague)
    expect(strip).toContain(hague)
    for (let i = 1; i < strip.length; i++) expect(strip[i].lab[0]).toBeGreaterThan(strip[i - 1].lab[0])
  })

  test('lighter, lighter, darker, darker comes back to the start, and repeats the same colours', () => {
    let strips = []
    const step = (paint, dir) => { const r = stepShade(strips, PAINTS, paint, dir); strips = r.strips; return r.next }
    const a = step(hague, 1), b = step(a, 1)
    expect(step(step(b, -1), -1)).toBe(hague)
    expect(step(hague, 1)).toBe(a)
    expect(step(a, 1)).toBe(b)
  })

  test('skips paints used elsewhere', () => {
    const strip = shadeStrip(PAINTS, hague)
    const i = strip.indexOf(hague)
    const { next } = stepShade([strip], PAINTS, hague, 1, [strip[i + 1].id])
    expect(next).toBe(strip[i + 2] ?? null)
  })
})
