import { describe, test, expect } from 'vitest'
import { schemeSummary } from '../../src/domain/scheme/summary.js'

const paint = (name) => ({ name })
const scheme = { main: paint('Hague Blue'), secondary: paint('Blue 20'), accent: paint('Viridian Tide') }

describe('schemeSummary', () => {
  test('names the three main colours and the room', () => {
    expect(schemeSummary(scheme, { roomType: 'Living room', orientation: 'N' }))
      .toBe('Hague Blue walls, with Blue 20 on the other walls and a Viridian Tide accent, for a north-facing living room.')
  })

  test('uses "an" before a vowel', () => {
    expect(schemeSummary({ ...scheme, accent: paint('Abstract Art') }, { orientation: 'E' }))
      .toBe('Hague Blue walls, with Blue 20 on the other walls and an Abstract Art accent, for an east-facing room.')
  })

  test('leaves out what is not known', () => {
    expect(schemeSummary({ main: paint('Hague Blue') })).toBe('Hague Blue walls.')
  })
})
