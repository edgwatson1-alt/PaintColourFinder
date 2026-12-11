import { describe, expect, test } from 'vitest'
import { PAINTS } from '../../src/data/paints.js'
import { FAMILY_ORDER } from '../../src/domain/paints/search.js'

const familyOf = (name, brand) => PAINTS.find(p => p.name === name && (!brand || p.brand === brand)).family

describe('colour families', () => {
  test('Lick purples are purples, by their own name', () => {
    const lickPurples = PAINTS.filter(p => p.brand === 'lick' && p.name.startsWith('Purple'))
    expect(lickPurples.length).toBeGreaterThan(0)
    for (const p of lickPurples) expect(p.family).toBe('purple')
  })

  test('muted heritage colours keep their hue', () => {
    expect(familyOf('Hague Blue')).toBe('blue')
    expect(familyOf('Green Smoke')).toBe('green')
    expect(familyOf('Pelt')).toBe('purple')
    expect(familyOf('Sulking Room Pink')).toBe('pink')
    expect(familyOf('Railings')).toBe('grey')
    expect(familyOf('Elephant\'s Breath')).toBe('neutral')
    expect(familyOf('Wimborne White')).toBe('white')
  })

  test('every paint is in a family the filters offer, and every family has paints', () => {
    for (const p of PAINTS) expect(FAMILY_ORDER).toContain(p.family)
    for (const f of FAMILY_ORDER) expect(PAINTS.some(p => p.family === f)).toBe(true)
  })
})
