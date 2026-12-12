// What gets shared from Swatches: a pile of cards, or a saved scheme, as a title, a line under it,
// and one row per colour ({ role, name, detail, hex }) for the share picture and message.

// The picture has room for this many colours; a bigger pile shares its first ones.
export const MAX_SHARED_COLOURS = 12

const colourCount = (n) => `${n} ${n === 1 ? 'colour' : 'colours'}`

// A pile of cards (or the loose cards), in the order they're laid out.
export function pileToShare(title, paints) {
  const shown = paints.slice(0, MAX_SHARED_COLOURS)
  return {
    title,
    subtitle: shown.length < paints.length ? `The first ${shown.length} of ${colourCount(paints.length)}` : colourCount(paints.length),
    rows: shown.map(p => ({ role: p.brandName || '', name: p.name, detail: p.code || '', hex: p.hex })),
  }
}

// A saved scheme, with each colour's place in the room.
export function savedSchemeToShare(scheme) {
  const sections = scheme.sections || []
  return {
    title: scheme.name,
    subtitle: [scheme.roomType, colourCount(sections.length)].filter(Boolean).join(' · '),
    rows: sections.map(x => ({ role: x.role, name: x.name, detail: '', hex: x.hex })),
  }
}
