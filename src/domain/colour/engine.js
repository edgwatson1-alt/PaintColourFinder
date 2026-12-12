// Colour maths in CIELAB / CIELCh, and the colour-wheel relationships used to suggest colours.
// Lab: [L*, a*, b*]. LCh: [lightness, chroma (strength), hue angle in degrees].

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function labToLch([L, a, b]) {
  const C = Math.sqrt(a * a + b * b)
  let h = Math.atan2(b, a) * 180 / Math.PI
  if (h < 0) h += 360
  return [L, C, h]
}

export function lchToLab([L, C, h]) {
  const r = h * Math.PI / 180
  return [L, C * Math.cos(r), C * Math.sin(r)]
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

// Blend two colours: t = 0 gives a, t = 1 gives b.
export const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t)

// CIEDE2000 colour difference (Sharma, Wu & Dalal 2005).
export function deltaE00(lab1, lab2) {
  const rad = Math.PI / 180
  const [L1, a1, b1] = lab1, [L2, a2, b2] = lab2
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2)
  const Cbar7 = ((C1 + C2) / 2) ** 7
  const G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + 25 ** 7)))
  const ap1 = (1 + G) * a1, ap2 = (1 + G) * a2
  const Cp1 = Math.hypot(ap1, b1), Cp2 = Math.hypot(ap2, b2)
  const hue = (b, a) => { if (a === 0 && b === 0) return 0; const h = Math.atan2(b, a) / rad; return h < 0 ? h + 360 : h }
  const hp1 = hue(b1, ap1), hp2 = hue(b2, ap2)

  const dL = L2 - L1, dC = Cp2 - Cp1
  const chromaProduct = Cp1 * Cp2
  let dh = 0
  if (chromaProduct !== 0) {
    dh = hp2 - hp1
    if (dh > 180) dh -= 360
    else if (dh < -180) dh += 360
  }
  const dH = 2 * Math.sqrt(chromaProduct) * Math.sin((dh / 2) * rad)

  const Lbar = (L1 + L2) / 2, Cpbar = (Cp1 + Cp2) / 2
  let hbar = hp1 + hp2
  if (chromaProduct !== 0) {
    hbar = Math.abs(hp1 - hp2) <= 180 ? hbar / 2 : hbar < 360 ? (hbar + 360) / 2 : (hbar - 360) / 2
  }
  const T = 1 - 0.17 * Math.cos((hbar - 30) * rad) + 0.24 * Math.cos(2 * hbar * rad)
    + 0.32 * Math.cos((3 * hbar + 6) * rad) - 0.20 * Math.cos((4 * hbar - 63) * rad)
  const SL = 1 + (0.015 * (Lbar - 50) ** 2) / Math.sqrt(20 + (Lbar - 50) ** 2)
  const SC = 1 + 0.045 * Cpbar
  const SH = 1 + 0.015 * Cpbar * T
  const Cpbar7 = Cpbar ** 7
  const RT = -2 * Math.sqrt(Cpbar7 / (Cpbar7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hbar - 275) / 25) ** 2)) * rad)
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH))
}
// Callers filter by brand before calling, so this ranks whatever list it is given.
export function nearest(paints, target, limit = 3) {
  return paints
    .map(p => ({ ...p, delta: deltaE00(target, p.lab) }))
    .sort((a, b) => a.delta - b.delta || String(a.id).localeCompare(String(b.id)))
    .slice(0, limit)
}

// How close a ΔE00 difference looks, in plain words.
export function labelDelta(d) {
  if (d < 1) return 'Near identical'
  if (d < 2) return 'Very close'
  if (d < 5) return 'Close'
  if (d < 10) return 'Related'
  return 'Loose'
}

// Colour-wheel relationships in CIELCh. key is the colour-theory name (used in code); name and note
// are what visitors see. Each entry gives target colours
// relative to the main paint: hue offsets in degrees and lightness offsets.
export const RELATIONSHIPS = [
  { key: 'monochromatic', name: 'Shades of your colour', note: 'Your colour, lighter and darker.', detail: 'One hue used at different lightness and strength levels. It gives a calm, cohesive room because nothing competes for attention. It is useful in small or busy rooms and for colour drenching (walls, woodwork and ceiling in tones of one colour). Add interest with texture, pattern and contrast in lightness.', targets: [{ dh: 0, dL: 12 }, { dh: 0, dL: -12 }, { dh: 0, dL: 24 }] },
  { key: 'analogous', name: 'Neighbouring colours', note: 'Colours that sit next to yours on the colour wheel.', detail: 'Colours that sit next to each other on the wheel, such as blue, blue-green and green. They share an undertone, so they feel harmonious and natural, like a landscape. This suits living rooms and bedrooms where you want variety without tension. Let one colour lead and use the others in smaller amounts.', targets: [{ dh: -30 }, { dh: 30 }, { dh: 60 }] },
  { key: 'complementary', name: 'Opposite colours', note: 'The colour across the wheel from yours, for contrast.', detail: 'Colours opposite each other on the wheel, such as blue and orange, or green and red. Each makes the other look stronger, which gives energy and contrast. In interiors, use one as the main colour and the other as a small accent (a cushion, a door or a vase), or soften both so they do not clash.', targets: [{ dh: 180 }, { dh: 180, dL: 12 }, { dh: 180, dL: -12 }] },
  { key: 'split-complementary', name: 'Softer opposites', note: 'The colours either side of your opposite, for a gentler contrast.', detail: 'A main colour plus the two colours either side of its opposite. You still get contrast, but it is gentler and easier to live with than a straight complementary pair. It is a good choice when you want a lively room without the starkness of opposites.', targets: [{ dh: 150 }, { dh: 210 }, { dh: 180, dL: 15 }] },
  { key: 'triadic', name: 'Three-way mix', note: 'Three colours spread evenly round the wheel.', detail: 'Three colours spaced evenly around the wheel, such as red, yellow and blue. Triadic schemes are vibrant and balanced, and suit playrooms, kitchens and eclectic spaces. To keep them calm, let one colour dominate, use muted versions and keep plenty of neutral around them.', targets: [{ dh: 120 }, { dh: 240 }, { dh: 120, dL: 15 }] },
  { key: 'tetradic', name: 'Bold mix', note: 'Two pairs of opposite colours, for a rich, lively room.', detail: 'Two complementary pairs, making four colours. It is the richest and hardest scheme to balance. In a room, pick one main colour, use the second for large furniture or a feature wall, and keep the other two for small accents. It works best with muted or deep tones.', targets: [{ dh: 90 }, { dh: 180 }, { dh: 270 }] },
]

// The colour a relationship target points at from a main colour (in LCh): turned dh degrees round the
// wheel and dL lighter. Turning a near-grey says nothing, so turned targets get a chroma of at least 20.
// [minL, maxL] keeps the lightness in a usable range.
export function wheelTarget([L, C, h], { dh = 0, dL = 0 }, [minL, maxL]) {
  return lchToLab([clamp(L + dL, minL, maxL), dh === 0 ? C : Math.max(C, 20), (h + dh + 360) % 360])
}

/**
 * For each relationship, the paints closest to its target colours.
 * Never returns the main paint and never repeats a paint within a section.
 * Near-neutral mains get a minimum chroma so hue rotation still means something.
 */
export function relatedColours(paints, main, perSection = 3) {
  const lch = labToLch(main.lab)
  // Hue-rotated relationships need paints that actually carry a hue;
  // near-greys match dark targets numerically but say nothing about the colour wheel.
  const chromatic = paints.filter(p => labToLch(p.lab)[1] >= 8)
  return RELATIONSHIPS.map(rel => {
    const used = new Set([main.id])
    const picks = []
    for (const t of rel.targets) {
      const target = wheelTarget(lch, t, [5, 97])
      const source = t.dh !== 0 && chromatic.length > perSection ? chromatic : paints
      const pick = nearest(source.filter(p => !used.has(p.id)), target, 1)[0]
      if (pick) { used.add(pick.id); picks.push(pick) }
      if (picks.length === perSection) break
    }
    return { ...rel, paints: picks }
  })
}

// sRGB hex -> CIELAB (D65), unrounded.
export function hexToLabExact(hex) {
  const [r, g, b] = hexToRgb(hex).map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047
  const y = r * 0.2126729 + g * 0.7151522 + b * 0.072175
  const z = (r * 0.0193339 + g * 0.119192 + b * 0.9503041) / 1.08883
  const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  const [fx, fy, fz] = [x, y, z].map(f)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

// sRGB hex -> CIELAB (D65), to 2 decimal places, as stored on every paint.
export const hexToLab = (hex) => hexToLabExact(hex).map(v => Number(v.toFixed(2)))

/**
 * Target colours for reworking a scheme around things being kept
 * (floor, cabinets, window frames, furniture...). Returns null with no anchors.
 * - secondary: the main wall a step darker, pulled towards the kept colours
 * - accent: echoes the most colourful kept item, at the main wall's lightness
 * - trim: a light neutral leaning the same way (warm/cool) as the kept colours
 * - textile: a softened main colour blended with the kept colours
 */
export function reworkTargets(mainLab, anchorLabs) {
  if (!anchorLabs?.length) return null
  const mean = [0, 1, 2].map(i => anchorLabs.reduce((s, l) => s + l[i], 0) / anchorLabs.length)
  const [mL] = mainLab
  const boldest = anchorLabs.reduce((best, l) => (labToLch(l)[1] > labToLch(best)[1] ? l : best))
  const [, bC, bh] = labToLch(boldest)
  return {
    secondary: mix([mL - 8, mainLab[1], mainLab[2]], mean, 0.35),
    accent: lchToLab([Math.min(85, Math.max(25, mL)), Math.max(bC, 25), bh]),
    trim: [92, mean[1] * 0.12, mean[2] * 0.12],
    textile: mix([mL, mainLab[1] * 0.55, mainLab[2] * 0.55], mean, 0.5),
  }
}
