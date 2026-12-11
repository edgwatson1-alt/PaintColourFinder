import { RELATIONSHIPS } from '../colour/engine.js'
import { LIGHT } from '../colour/scheme.js'
import { orientationName } from '../room.js'

// Explains a rework in plain words: which colour-wheel method it used, which colours it changed and how.

// "30° clockwise round the colour wheel from Hague Blue, lighter", from a method's target (see RELATIONSHIPS).
export function wheelStep({ dh = 0, dL = 0 }, from) {
  const hue = dh === 0 ? `the same hue as ${from}`
    : Math.abs(dh) === 180 ? `the opposite hue to ${from}`
      : `${Math.abs(dh)}° ${dh > 0 ? 'clockwise' : 'anticlockwise'} round the colour wheel from ${from}`
  const light = dL > 0 ? ', lighter' : dL < 0 ? ', darker' : ''
  return hue + light
}

// How the method chose the colour for one role. Empty when the role isn't built from the wheel.
export function reworkHow(key, method, from) {
  const [t0, t1, t2] = method.targets
  if (key === 'secondary') return `Closest paint to ${wheelStep(t0, from)}.`
  if (key === 'accent') return `Closest paint to ${wheelStep(t1, from)}.`
  if (key === 'textile') return `Closest paint to ${wheelStep(t2, from)}, softened for fabrics.`
  if (key === 'cabinets') return `Closest paint to ${wheelStep(t0, from)}, deepened for cabinets.`
  if (key === 'trim') return 'A light neutral, leaning warm or cool to match what you are keeping, for woodwork and ceilings.'
  return ''
}

const NOT_FROM_WHEEL = ['Keeping list', 'Typical choice']

// Everything the rework panel says, for a built scheme and the roles on show.
export function describeRework(scheme, roles, orientation) {
  const methodIndex = RELATIONSHIPS.findIndex(r => r.name === scheme.method)
  const method = RELATIONSHIPS[methodIndex]
  const why = (key) => scheme.why[key] || {}
  const changed = roles.filter(r => r.key !== 'main' && !why(r.key).locked && !NOT_FROM_WHEEL.includes(why(r.key).method))
  const anchors = scheme.anchors.map(a => a.matchName ? `${a.name} (${a.matchName})` : a.name)
  return {
    total: RELATIONSHIPS.length,
    methodNames: RELATIONSHIPS.map(r => r.name),
    methodNumber: methodIndex + 1,
    nextMethodNumber: (methodIndex + 1) % RELATIONSHIPS.length + 1,
    method,
    builtFrom: `Built from ${scheme.main.name}${anchors.length ? `, blended towards ${anchors.join(', ')}` : ''}.`,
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
