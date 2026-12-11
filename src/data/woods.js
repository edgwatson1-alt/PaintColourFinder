import { hexToLab } from '../domain/colour/engine.js'

// Typical on-screen tones for common wood floor finishes. Indicative only.
const rows = `
Whitewashed oak|#D9CDB8
Light oak|#D2B48C
Natural oak|#C19A6B
Golden oak|#B07D3E
Smoked oak|#7A5C44
Grey-washed oak|#A59B8C
Ash|#D8C7A5
Maple|#E0C8A0
Birch|#E3CFA8
Beech|#C9A27A
Pine|#D6B37A
Bamboo|#C8A464
Teak|#9C6B3C
Cherry|#8E4B32
Mahogany|#6B2F22
Walnut|#5C4033
Dark walnut|#3F2A1E
Wenge|#3B2A22
Ebony|#2B211C
Reclaimed pine|#A57C52
`

export const WOOD_COLOURS = rows.trim().split('\n').map(line => {
  const [name, hex] = line.split('|')
  return {
    id: `wood-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name, hex, lab: hexToLab(hex),
    brand: 'wood', brandName: 'Wood floor', code: '', family: 'wood',
    isNeutral: false, undertone: { family: 'warm-yellow', strength: 'clear', relative: 'wood tone' },
  }
})
