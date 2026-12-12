import { RELATIONSHIPS } from '../colour/engine.js'
import { LIGHT } from '../colour/scheme.js'
import { orientationName } from '../room.js'

// Explains a rework in plain words: which mix of colours it used, which colours it changed and how.

// Where a method's target sits relative to a colour, in plain words (see RELATIONSHIPS):
// "a lighter shade of Hague Blue", "the opposite of Hague Blue", "a neighbour of Hague Blue, a little darker".
export function wheelStep({ dh = 0, dL = 0 }, from) {
  if (dh === 0) return `a ${dL < 0 ? 'darker' : 'lighter'} shade of ${from}`
  const where = Math.abs(dh) === 180 ? 'the opposite of' : Math.abs(dh) <= 60 ? 'a neighbour of' : 'a contrast to'
  const light = dL > 0 ? ', a little lighter' : dL < 0 ? ', a little darker' : ''
  return `${where} ${from}${light}`
}

const sentence = (text) => text[0].toUpperCase() + text.slice(1)

// How the method chose the colour for one role. Empty when the role isn't built from the wheel.
export function reworkHow(key, method, from) {
  const [t0, t1, t2] = method.targets
  if (key === 'secondary') return `${sentence(wheelStep(t0, from))}.`
  if (key === 'accent') return `${sentence(wheelStep(t1, from))}.`
  if (key === 'textile') return `${sentence(wheelStep(t2, from))}, softened for fabrics.`
  if (key === 'cabinets') return `${sentence(wheelStep(t0, from))}, deepened for cabinets.`
  if (key === 'trim') return "A light neutral for woodwork and ceilings, warm or cool to suit what you're keeping."
  return ''
}

const NOT_FROM_WHEEL = ['Keeping list', 'Typical choice']

// Everything the rework panel says, for a built scheme and the roles on show.
export function describeRework(scheme, roles, orientation) {
  const method = RELATIONSHIPS.find(r => r.name === scheme.method)
  const why = (key) => scheme.why[key] || {}
  const changed = roles.filter(r => r.key !== 'main' && !why(r.key).locked && !NOT_FROM_WHEEL.includes(why(r.key).method))
  const anchors = scheme.anchors.map(a => a.matchName ? `${a.name} (${a.matchName})` : a.name)
  return {
    method,
    builtFrom: `Based on ${scheme.main.name}${anchors.length ? `, nudged towards ${anchors.join(', ')}` : ''}.`,
    changes: method ? changed.map(r => ({
      key: r.key, label: r.bar, name: scheme[r.key].name,
      how: reworkHow(r.key, method, scheme.main.name)
        // Otherwise the engine's own reason, without the method intro and light note it repeats.
        || (why(r.key).reason || '').replace(`${method.name}: ${method.note} `, '').replace(/ [A-Z][a-z-]*-facing: .*$/, ''),
    })) : [],
    light: orientation ? { label: `${orientationName(orientation)}-facing room:`, note: LIGHT[orientation].note.split('. ').slice(-1)[0] } : null,
    locked: roles.filter(r => why(r.key).locked).map(r => r.bar),
  }
}
