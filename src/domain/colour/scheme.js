import { clamp, labToLch, mix, nearest, RELATIONSHIPS, wheelTarget } from './engine.js'
import { orientationName } from '../room.js'

// Builds a room scheme around the colour you like. Pure functions, no React.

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

// The colour to look for so the paint looks right in this light.
export function adjustForLight(lab, orientation) {
  const l = LIGHT[orientation]
  if (!l) return lab
  return [clamp(lab[0] + l.light, 5, 97), lab[1] * l.chroma, lab[2] * l.chroma + l.warm]
}

// Rework targets stay between these lightnesses, so they never ask for black or pure white.
const WHEEL_L = [8, 95]
const PAINT_ROLES = ['secondary', 'accent', 'trim', 'textile', 'cabinets']
const NOT_PAINT = ['floor', 'window'] // things in the room that aren't painted

// Used when you haven't said what you're keeping.
const DEFAULT_ITEMS = {
  floor: { name: 'Oak floor', hex: '#B89A73', brandName: 'Keeping', code: '', lab: [63, 5, 24], isNeutral: false },
  window: { name: 'White window frames', hex: '#F3F2EE', brandName: 'Keeping', code: '', lab: [95.4, -0.2, 1.9], isNeutral: true },
}
const DEFAULT_REASONS = {
  floor: 'A typical oak floor. Swap it, or add your floor to the keeping list.',
  window: 'Typical white window frames. Swap them, or add yours to the keeping list.',
}

const methodFor = (reworkStep) => RELATIONSHIPS[(reworkStep - 1) % RELATIONSHIPS.length]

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
  const { unlocked = {}, reworkStep = 0 } = args
  const newMain = reworkStep > 0 && unlocked.main ? newMainWalls(args) : null
  if (!newMain) return buildAround(args)
  const m = methodFor(reworkStep)
  const built = buildAround({ ...args, main: newMain, unlocked: { ...unlocked, main: false } })
  built.why.main = { method: m.name, reason: `Unlocked, so the rework picked new main walls from your colour: ${m.note} Everything else is built around them.`, locked: false, startsLocked: true }
  return built
}

// Unlocked main walls in a rework: the closest other paint to the method's first target.
function newMainWalls({ main, pool, reworkStep, orientation }) {
  const target = wheelTarget(labToLch(main.lab), methodFor(reworkStep).targets[0], WHEEL_L)
  const others = pool.filter(p => p.id !== main.id && p.hex.toUpperCase() !== main.hex.toUpperCase())
  return nearest(others, adjustForLight(target, orientation), 1)[0] || null
}

// Keeps track of the paints already in the scheme, so no paint (or identical colour) is used twice.
function usedColours(main) {
  const ids = new Set([main.id]), hexes = new Set([main.hex.toUpperCase()])
  const reserve = (p) => { if (p) { if (p.id) ids.add(p.id); hexes.add(p.hex.toUpperCase()) } return p }
  return {
    reserve,
    // The first paint in a ranked list that isn't used yet, now reserved.
    take: (ranked) => { const pick = ranked.find(p => !ids.has(p.id) && !hexes.has(p.hex.toUpperCase())); return pick ? reserve(pick) : null },
  }
}

// Step 1: the fixed things. Pinned colours, then what you're keeping, then a typical floor and windows.
function placeFixed({ roles, why, used, kept, pins, unlocked, isKitchen }) {
  const applies = (key) => key !== 'cabinets' || isKitchen
  for (const key of [...NOT_PAINT, 'cabinets', ...PAINT_ROLES].filter(applies)) {
    if (!pins[key]) continue
    roles[key] = used.reserve(pins[key])
    why[key] = { method: 'Locked', reason: 'You chose or locked this colour, so reworks leave it alone.', locked: true }
  }
  for (const key of [...NOT_PAINT, 'cabinets'].filter(applies)) {
    const item = kept.find(k => k.kind === key)
    // Unlocked kept cabinets are free for the scheme to choose; floors and windows aren't paint, so they stay.
    if (roles[key] || !item || (unlocked[key] && key === 'cabinets')) continue
    roles[key] = item
    used.reserve({ hex: item.hex })
    why[key] = { method: 'Keeping list', reason: `Matches the ${item.name.toLowerCase()} you are keeping${item.matchName ? ` (${item.matchName})` : ''}.`, locked: !unlocked[key], startsLocked: true }
  }
  for (const key of NOT_PAINT) {
    if (roles[key]) continue
    roles[key] = DEFAULT_ITEMS[key]
    used.reserve({ hex: DEFAULT_ITEMS[key].hex })
    why[key] = { method: 'Typical choice', reason: DEFAULT_REASONS[key], locked: false }
  }
}

// Step 2: everything the user has fixed (kept items and pinned colours), once each by colour.
// Suggestions are pulled towards their average colour.
function anchorsOf(kept, pins) {
  const all = [...kept, ...Object.values(pins).filter(Boolean)]
  return all.filter((a, i) => a?.lab && all.findIndex(o => o.hex === a.hex) === i)
}

const averageLab = (items) => [0, 1, 2].map(i => items.reduce((s, a) => s + a.lab[i], 0) / items.length)

// Step 3a: targets for a standard scheme, all from the main colour.
function standardTargets(main, anchors, pull) {
  const [mL] = labToLch(main.lab)
  const [, a, b] = main.lab
  const some = anchors.length > 0
  return {
    secondary: { lab: pull([mL - 8, a, b], some ? 0.2 : 0), method: 'Monochromatic', reason: 'Same hue as your main colour, one step darker, for the other walls.' },
    accent: { lab: main.lab, method: 'Closest neighbour', reason: 'The nearest different paint to your main colour, for a quiet accent.' },
    trim: { lab: null, method: 'Lightest neutral', reason: 'The lightest neutral in the selected brands, for woodwork and ceilings.', neutral: true },
    textile: { lab: pull([mL, a * 0.55, b * 0.55], some ? 0.35 : 0), method: 'Softened main', reason: 'A softer, less saturated version of your main colour for fabrics.' },
    cabinets: { lab: [Math.max(15, mL - 25), a, b], method: 'Deeper main', reason: 'A deeper tone of your main colour to ground the kitchen.' },
  }
}

// Step 3b: targets for a rework, from the method's three colour-wheel targets.
function wheelTargets(main, method, anchors, pull) {
  const [t0, t1, t2] = method.targets.map(t => wheelTarget(labToLch(main.lab), t, WHEEL_L))
  const intro = `${method.name}: ${method.note}`
  const mean = anchors.length ? averageLab(anchors) : null
  return {
    secondary: { lab: pull(t0), method: method.name, reason: `${intro} Used for the other walls.` },
    accent: { lab: pull(t1, 0.15), method: method.name, reason: `${intro} Used as the accent.` },
    textile: { lab: pull(mix(t2, [t2[0], t2[1] * 0.6, t2[2] * 0.6], 0.5), 0.35), method: method.name, reason: `${intro} Softened for fabrics.` },
    cabinets: { lab: pull([Math.max(15, t0[0] - 20), t0[1], t0[2]], 0.2), method: method.name, reason: `${intro} Deepened for kitchen cabinets.` },
    trim: {
      lab: mean ? [92, mean[1] * 0.12, mean[2] * 0.12] : [93, 0, 2], method: 'Light neutral', neutral: true,
      reason: anchors.length ? 'A light neutral leaning the same way (warm or cool) as the things you are keeping.' : 'A light neutral for woodwork and ceilings.',
    },
  }
}

// Step 4: the paint for one role, closest to its target as seen in the room's light.
function pickFor(target, { pool, neutrals, used, orientation }) {
  const ranked = (list, lab) => nearest(list, lab, list.length)
  if (target.neutral && !target.lab) {
    // The lightest neutral; in a room with known light, the neutral that looks most like it there.
    const lightest = [...neutrals].sort((a, b) => b.lab[0] - a.lab[0])
    return LIGHT[orientation] ? used.take(ranked(neutrals, adjustForLight(lightest[0]?.lab || [95, 0, 0], orientation))) : used.take(lightest)
  }
  const lab = adjustForLight(target.lab, orientation)
  return used.take(ranked(target.neutral ? neutrals : pool, lab))
}

// The scheme around one main colour.
function buildAround({ main, pool, kept = [], pins = {}, unlocked = {}, roomType = '', orientation = '', reworkStep = 0 }) {
  const isKitchen = roomType === 'Kitchen'
  const used = usedColours(main)
  const roles = { main }
  const why = { main: { method: 'Your colour', reason: 'The colour you chose. The main walls are the basis: everything else is built around them.', locked: !unlocked.main, startsLocked: true } }

  placeFixed({ roles, why, used, kept, pins, unlocked, isKitchen })

  const anchors = anchorsOf(kept, pins)
  const mean = anchors.length ? averageLab(anchors) : null
  const pull = (lab, t = 0.25) => mean ? mix(lab, mean, t) : lab
  const method = reworkStep > 0 ? methodFor(reworkStep) : null
  const targets = method ? wheelTargets(main, method, anchors, pull) : standardTargets(main, anchors, pull)

  const light = LIGHT[orientation]
  const lightNote = light ? ` ${orientationName(orientation)}-facing: ${light.note.split('. ').slice(-1)[0].replace(/\.$/, '')}.` : ''
  const neutrals = pool.filter(p => p.isNeutral)
  for (const key of PAINT_ROLES) {
    if (roles[key] || (key === 'cabinets' && !isKitchen)) continue
    const target = targets[key]
    // If nothing suits, the nearest paint to a soft white.
    const pick = pickFor(target, { pool, neutrals, used, orientation }) || used.take(nearest(pool, adjustForLight([95, 0, 0], orientation), pool.length))
    if (pick) { roles[key] = pick; why[key] = { method: target.method, reason: target.reason + lightNote, locked: false } }
  }
  return { roles, why, method: method?.name || null, anchors }
}
