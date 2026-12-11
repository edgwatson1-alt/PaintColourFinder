import { describe, expect, test } from 'vitest'
import { technicalText, technicalValues, toCmyk } from '../../src/domain/colour/technical.js'

const paint = { name: 'Hague Blue', brandName: 'Farrow & Ball', code: 'No. 30', hex: '#3d4b52' }

describe('technical colour values', () => {
  test('hex, RGB, CMYK and L*a*b* for a paint', () => {
    const values = Object.fromEntries(technicalValues(paint).map(v => [v.label, v.value]))
    expect(values.Hex).toBe('#3D4B52')
    expect(values.RGB).toBe('61, 75, 82')
    expect(values.CMYK).toBe('26%, 9%, 0%, 68%')
    expect(values['L*a*b*']).toMatch(/^31\.\d, -\d\.\d, -\d\.\d$/)
  })

  test('CMYK edge cases', () => {
    expect(toCmyk([0, 0, 0])).toEqual([0, 0, 0, 100])
    expect(toCmyk([255, 255, 255])).toEqual([0, 0, 0, 0])
    expect(toCmyk([255, 0, 0])).toEqual([0, 100, 100, 0])
  })

  test('the card as text names the paint and every value', () => {
    const text = technicalText(paint, 'example.com')
    expect(text.split('\n')[0]).toBe('Hague Blue · Farrow & Ball No. 30')
    for (const label of ['Hex', 'RGB', 'CMYK', 'L*a*b*']) expect(text).toContain(`${label}: `)
  })
})
