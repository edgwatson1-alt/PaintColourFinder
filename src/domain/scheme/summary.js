import { orientationName } from '../room.js'

// One plain sentence that sums up a scheme, e.g.
// "Hague Blue walls, with Blue 20 on the other walls and a Viridian Tide accent, for a north-facing living room."
export function schemeSummary(scheme, { roomType, orientation } = {}) {
  const parts = [`${scheme.main.name} walls`]
  const extras = []
  if (scheme.secondary) extras.push(`${scheme.secondary.name} on the other walls`)
  if (scheme.accent) extras.push(`${article(scheme.accent.name)} ${scheme.accent.name} accent`)
  if (extras.length) parts.push(`, with ${extras.join(' and ')}`)
  const room = roomPhrase(roomType, orientation)
  if (room) parts.push(`, for ${room}`)
  return parts.join('') + '.'
}

// "a north-facing living room", "a living room", "a north-facing room" or ''.
function roomPhrase(roomType, orientation) {
  const facing = orientation ? `${orientationName(orientation).toLowerCase()}-facing` : ''
  const room = roomType ? roomType.toLowerCase() : facing ? 'room' : ''
  if (!room) return ''
  const words = [facing, room].filter(Boolean).join(' ')
  return `${article(words)} ${words}`
}

const article = (word) => /^[aeiou]/i.test(word) ? 'an' : 'a'
