import { nearest, labToLch, RELATIONSHIPS, lchToLab } from './engine.js'

// How daylight from each direction changes paint, and how picks compensate.
// warm: shift on b* (positive = yellower/warmer); light: shift on L*; chroma: multiplier.
export const LIGHT = {
  N: { warm: 5, light: 4, chroma: 1, note: 'North light is cool and indirect all day, so colours look greyer, bluer and darker. Picks lean warmer and a little lighter to compensate; cool greys can feel cold here.' },
  NE: { warm: 4, light: 3, chroma: 1, note: 'North-east light is cool for most of the day with brief early sun. Picks lean warmer and slightly lighter.' },
  E: { warm: 2, light: 2, chroma: 1, note: 'East light is bright and warm in the morning, then cooler and flatter. Picks lean slightly warm so the room stays welcoming in the afternoon.' },
  SE: { warm: 1, light: 1, chroma: 1, note: 'South-east light is generous in the morning and softens by afternoon. Only a gentle warm nudge is needed.' },
  S: { warm: -3, light: -1, chroma: 0.88, note: 'South light is strong and warm for much of the day, which intensifies colour. Picks are slightly cooler and softer so they do not turn overpowering.' },
  SW: { warm: -2, light: 0, chroma: 0.9, note: 'South-west light builds to strong, warm afternoon sun. Picks are a touch cooler and softer.' },
  W: { warm: -1, light: 1, chroma: 0.94, note: 'West light is cool in the morning and golden in the evening. Picks are balanced, slightly softened for the warm evening light.' },
  NW: { warm: 3, light: 3, chroma: 1, note: 'North-west light is cool for much of the day with some late summer warmth. Picks lean warmer and a little lighter.' },
}

export function adjustForLight(lab, orientation) {
  const l = LIGHT[orientation]
  if (!l) return lab
  return [Math.min(97, Math.max(5, lab[0] + l.light)), lab[1] * l.chroma, lab[2] * l.chroma + l.warm]
}

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t)
const PAINT_ROLES = ['secondary', 'accent', 'trim', 'textile', 'cabinets']

const DEFAULT_ITEMS = {
  floor: { name: 'Oak floor', hex: '#B89A73', brandName: 'Keeping', code: '', lab: [63, 5, 24], isNeutral: false },
  window: { name: 'White window frames', hex: '#F3F2EE', brandName: 'Keeping', code: '', lab: [95.4, -0.2, 1.9], isNeutral: true },
}

/**
 * Build a scheme.
 * main: the colour you like (always the basis).
 * pool: paints to choose from.
 * kept: things you're keeping [{ kind, lab, hex, name, ... }] (already filtered by the caller).
 * pins: { role: paint } chosen or locked by the user. Pinned roles never change.
 * unlocked: { role: true } for colours that start locked (the main colour and kept items)
 *   but which the user has unlocked. Every colour is simply locked or unlocked.
 * reworkStep: 0 = standard scheme; n > 0 uses colour-wheel method (n - 1) % 6 for unlocked roles.
 * The main walls are always the basis. If they are unlocked, a rework picks new main walls
 * (by the same colour-wheel method) and builds everything else around them.
 * Returns { roles: { key: paint }, why: { key: { method, reason, locked, startsLocked } }, method, anchors }.
 */
export function buildScheme(args) {
  const { main, pool, unlocked = {}, reworkStep = 0 } = args
  if (reworkStep > 0 && unlocked.main) {
    const m = RELATIONSHIPS[(reworkStep - 1) % RELATIONSHIPS.length]
    const [L, C, h] = labToLch(main.lab)
    const t = m.targets[0]
    const target = lchToLab([Math.min(95, Math.max(8, L + (t.dL || 0))), t.dh === 0 ? C : Math.max(C, 20), (h + t.dh + 360) % 360])
    const next = nearest(pool.filter(p => p.id !== main.id && p.hex.toUpperCase() !== main.hex.toUpperCase()), adjustForLight(target, args.orientation), 1)[0]
    if (next) {
      const built = buildOne({ ...args, main: next, unlocked: { ...unlocked, main: false } })
      built.why.main = { method: m.name, reason: `Unlocked, so the rework picked new main walls from your colour: ${m.note} Everything else is built around them.`, locked: false, startsLocked: true }
      return built
    }
  }
  return buildOne(args)
}

function buildOne({ main, pool, kept = [], pins = {}, unlocked = {}, roomType = '', orientation = '', reworkStep = 0 }) {
  const usedIds = new Set([main.id]), usedHex = new Set([main.hex.toUpperCase()])
  const reserve = (p) => { if (p) { if (p.id) usedIds.add(p.id); usedHex.add(p.hex.toUpperCase()) } return p }
  const take = (ranked) => {
    const pick = ranked.find(p => !usedIds.has(p.id) && !usedHex.has(p.hex.toUpperCase()))
    return pick ? reserve(pick) : null
  }
  const byDistance = (lab) => nearest(pool, lab, pool.length)
  const light = LIGHT[orientation]
  const lightNote = light ? ` ${dirName(orientation)}-facing: ${light.note.split('. ').slice(-1)[0].replace(/\.$/, '')}.` : ''

  const roles = { main }, why = { main: { method: 'Your colour', reason: 'The colour you chose. The main walls are the basis: everything else is built around them.', locked: !unlocked.main, startsLocked: true } }
  const isKitchen = roomType === 'Kitchen'

  // 1. Fixed things first: pins, then kept items, then defaults for non-paint items.
  for (const key of ['floor', 'window', 'cabinets', ...PAINT_ROLES]) {
    if (key === 'cabinets' && !isKitchen) continue
    if (pins[key]) { roles[key] = reserve(pins[key]); why[key] = { method: 'Locked', reason: 'You chose or locked this colour, so reworks leave it alone.', locked: true } }
  }
  for (const key of ['floor', 'window', 'cabinets']) {
    if (roles[key] || (key === 'cabinets' && !isKitchen)) continue
    const k = kept.find(item => item.kind === key)
    if (!k) continue
    // Unlocked kept cabinets are free for the scheme to choose; floors and windows aren't paint, so they stay.
    if (unlocked[key] && key === 'cabinets') continue
    roles[key] = k; usedHex.add(k.hex.toUpperCase())
    why[key] = { method: 'Keeping list', reason: `Matches the ${k.name.toLowerCase()} you are keeping${k.matchName ? ` (${k.matchName})` : ''}.`, locked: !unlocked[key], startsLocked: true }
  }
  for (const key of ['floor', 'window']) {
    if (roles[key]) continue
    roles[key] = DEFAULT_ITEMS[key]; usedHex.add(DEFAULT_ITEMS[key].hex.toUpperCase())
    why[key] = { method: 'Typical choice', reason: key === 'floor' ? 'A typical oak floor. Swap it, or add your floor to the keeping list.' : 'Typical white window frames. Swap them, or add yours to the keeping list.', locked: false }
  }

  // 2. Anchors: everything the user has fixed, used to pull suggestions towards it.
  const anchors = [...kept, ...Object.values(pins).filter(Boolean)].filter((a, i, all) => a?.lab && all.findIndex(o => o.hex === a.hex) === i)
  const anchorMean = anchors.length ? [0, 1, 2].map(i => anchors.reduce((s, a) => s + a.lab[i], 0) / anchors.length) : null
  const withAnchors = (lab, t = 0.25) => anchorMean ? mix(lab, anchorMean, t) : lab

  // 3. Targets for the paint roles.
  const [mL, mC, mh] = labToLch(main.lab)
  let method = null
  const targets = {}
  if (reworkStep > 0) {
    method = RELATIONSHIPS[(reworkStep - 1) % RELATIONSHIPS.length]
    const at = (t) => lchToLab([Math.min(95, Math.max(8, mL + (t.dL || 0))), t.dh === 0 ? mC : Math.max(mC, 20), (mh + t.dh + 360) % 360])
    const [t0, t1, t2] = method.targets.map(at)
    const reason = `${method.name}: ${method.note}`
    targets.secondary = { lab: withAnchors(t0), method: method.name, reason: `${reason} Used for the other walls.` }
    targets.accent = { lab: withAnchors(t1, 0.15), method: method.name, reason: `${reason} Used as the accent.` }
    targets.textile = { lab: withAnchors(mix(t2, [t2[0], t2[1] * 0.6, t2[2] * 0.6], 0.5), 0.35), method: method.name, reason: `${reason} Softened for fabrics.` }
    targets.cabinets = { lab: withAnchors([Math.max(15, t0[0] - 20), t0[1], t0[2]], 0.2), method: method.name, reason: `${reason} Deepened for kitchen cabinets.` }
    targets.trim = { lab: anchorMean ? [92, anchorMean[1] * 0.12, anchorMean[2] * 0.12] : [93, 0, 2], method: 'Light neutral', reason: anchors.length ? 'A light neutral leaning the same way (warm or cool) as the things you are keeping.' : 'A light neutral for woodwork and ceilings.', neutral: true }
  } else {
    targets.secondary = { lab: withAnchors([mL - 8, main.lab[1], main.lab[2]], anchors.length ? 0.2 : 0), method: 'Monochromatic', reason: 'Same hue as your main colour, one step darker, for the other walls.' }
    targets.accent = { lab: main.lab, method: 'Closest neighbour', reason: 'The nearest different paint to your main colour, for a quiet accent.' }
    targets.trim = { lab: null, method: 'Lightest neutral', reason: 'The lightest neutral in the selected brands, for woodwork and ceilings.', neutral: true }
    targets.textile = { lab: withAnchors([mL, main.lab[1] * 0.55, main.lab[2] * 0.55], anchors.length ? 0.35 : 0), method: 'Softened main', reason: 'A softer, less saturated version of your main colour for fabrics.' }
    targets.cabinets = { lab: [Math.max(15, mL - 25), main.lab[1], main.lab[2]], method: 'Deeper main', reason: 'A deeper tone of your main colour to ground the kitchen.' }
  }

  // 4. Fill unlocked paint roles, adjusting for the room's light.
  const neutrals = pool.filter(p => p.isNeutral)
  for (const key of PAINT_ROLES) {
    if (roles[key] || (key === 'cabinets' && !isKitchen)) continue
    const t = targets[key]
    let pick
    if (t.neutral && !t.lab) {
      const lightest = [...neutrals].sort((a, b) => b.lab[0] - a.lab[0])
      pick = light ? take(nearest(neutrals, adjustForLight(lightest[0]?.lab || [95, 0, 0], orientation), neutrals.length)) : take(lightest)
    } else {
      const lab = adjustForLight(t.lab, orientation)
      pick = t.neutral ? take(nearest(neutrals, lab, neutrals.length)) : take(byDistance(lab))
    }
    pick ||= take(byDistance(adjustForLight([95, 0, 0], orientation)))
    if (pick) { roles[key] = pick; why[key] = { method: t.method, reason: t.reason + (light ? lightNote : ''), locked: false } }
  }
  return { roles, why, method: method?.name || null, anchors }
}

function dirName(o) {
  return { N: 'North', NE: 'North-east', E: 'East', SE: 'South-east', S: 'South', SW: 'South-west', W: 'West', NW: 'North-west' }[o]
}
