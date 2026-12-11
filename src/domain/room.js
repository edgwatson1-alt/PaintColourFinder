// The room the scheme is for: what kind of room, which way its window faces,
// and what the user is keeping. Plain data and rules, no React.

export const ORIENTATIONS = {
  N: ['North', 'Cool, diffuse light can make colours look greyer and darker.'],
  NE: ['North-east', 'Cool light, with brief soft sun early on summer mornings.'],
  E: ['East', 'Bright morning sun, then quieter light later in the day.'],
  SE: ['South-east', 'Generous morning sun and softer light by early afternoon.'],
  S: ['South', 'Strong, warm light for much of the day.'],
  SW: ['South-west', 'Warm, stronger afternoon and evening light.'],
  W: ['West', 'Golden late-afternoon and evening light.'],
  NW: ['North-west', 'Cool light for much of the day, with some late summer warmth.'],
}

// Clockwise from north, as drawn on the compass.
export const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

export const orientationName = (point) => ORIENTATIONS[point]?.[0] ?? ''
export const orientationNote = (point) => ORIENTATIONS[point]?.[1] ?? ''

export const ROOM_TYPES = ['Living room', 'Kitchen', 'Bedroom', 'Bathroom', 'Dining room', 'Hall / landing', 'Home office', "Children's room"]

export const KEEPING_KINDS = [
  { kind: 'floor', label: 'Floor' },
  { kind: 'worktop', label: 'Worktop' },
  { kind: 'window', label: 'Window frames' },
  { kind: 'sofa', label: 'Sofa' },
  { kind: 'armchair', label: 'Armchair' },
  { kind: 'curtains', label: 'Curtains' },
  { kind: 'rug', label: 'Rug' },
  { kind: 'table', label: 'Table' },
  { kind: 'cabinets', label: 'Cabinets' },
  { kind: 'furniture', label: 'Other furniture' },
]

// Your room asks one question at a time (progressive disclosure keeps each decision small).
export const ROOM_QUESTIONS = [
  { key: 'type', short: 'Room' },
  { key: 'light', short: 'Window faces' },
  { key: 'keeping', short: 'Keeping' },
]

// Whether a room question has an answer yet (so the page offers Next rather than Skip).
export function isAnswered(key, { roomType, orientation, lightUnsure, hasKeeping } = {}) {
  if (key === 'type') return !!roomType
  if (key === 'light') return !!orientation || !!lightUnsure
  return !!hasKeeping
}

// Something the user is keeping, matched to its closest paint colour.
export const keptItem = (kind, paint) => ({
  name: kind.label, kind: kind.kind, hex: paint.hex, lab: paint.lab, matchName: `${paint.name} (${paint.brandName})`,
})

// The one-line summary of each answered question.
export function roomAnswers({ roomType, orientation, lightUnsure, hasKeeping, kept }) {
  return {
    type: roomType || 'Not chosen',
    light: orientation ? orientationName(orientation) : lightUnsure ? 'Not sure' : 'Not chosen',
    keeping: hasKeeping === 'yes' ? `${kept.length} item${kept.length === 1 ? '' : 's'}` : hasKeeping === 'no' ? 'Nothing' : 'Not chosen',
  }
}

// Advice shown under an answer, because tapping an answer moves straight on.
export function roomAnswerNotes({ roomType, orientation }) {
  return {
    type: roomType === 'Kitchen' ? 'Your scheme will include a section for the cabinets.' : '',
    light: orientationNote(orientation),
    keeping: '',
  }
}
