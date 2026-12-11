// Builds the prompt sent with a room photo to the user's AI app so it
// can show roughly how the room would look painted in the scheme.

const ROLE_USE = {
  main: 'Main walls (about 60% of the room)',
  secondary: 'Other walls or a feature wall (about 30%)',
  accent: 'Accent (about 10%): a door, alcove, cushions or a vase',
  trim: 'Woodwork: skirting boards, door frames and window sills',
  floor: 'Floor',
  textile: 'Fabrics: curtains, cushions, throws',
  window: 'Window frames',
  cabinets: 'Kitchen cabinets',
}

const LIGHT = {
  N: 'north', NE: 'north-east', E: 'east', SE: 'south-east',
  S: 'south', SW: 'south-west', W: 'west', NW: 'north-west',
}

const describe = (paint) => {
  const brand = [paint.brandName, paint.code].filter(Boolean).join(' ')
  return `${paint.name}${brand ? ` by ${brand}` : ''} (${paint.hex.toUpperCase()})`
}

// A colour drench paints everything in the main colour, so these roles drop out of the list.
const DRENCHED = ['main', 'secondary', 'trim']

// In a drench the doors are the main colour, so the accent goes elsewhere.
const DRENCH_USE = { ...ROLE_USE, accent: 'Accent (about 10%): an alcove, cushions or a vase' }

const roleLine = ({ key, paint, kept }, uses = ROLE_USE) =>
  `- ${uses[key] || key}: ${kept ? `keep as it is (close to ${describe(paint)})` : describe(paint)}`

// The paint lines. Drench: walls, ceiling, woodwork and internal doors all in the main colour.
// Otherwise: the ceiling stays as it is and the woodwork follows the scheme.
function paintLines(roles, drench) {
  if (!drench) return [...roles.map(r => roleLine(r)), '- Ceiling: leave it as it is']
  const main = roles.find(r => r.key === 'main')
  return [
    `- Colour drench: walls, ceiling, woodwork (skirting boards, door frames, window sills) and internal doors all in ${describe(main.paint)}`,
    ...roles.filter(r => !DRENCHED.includes(r.key)).map(r => roleLine(r, DRENCH_USE)),
  ]
}

/**
 * roles: [{ key, paint, kept }] in the order shown on the scheme.
 * kept: true when the colour comes from something the person is keeping.
 * drench: true to paint the whole room in the main colour (see paintLines).
 */
export function roomPreviewPrompt({ roles, roomType, orientation, drench = false }) {
  const room = roomType ? roomType.toLowerCase() : 'room'
  const lines = paintLines(roles, drench)
  const light = LIGHT[orientation]
  return [
    `This is a photo of my ${room}. Please create an image of this same room repainted in the paint scheme below, so I can get an idea of how it would look.`,
    '',
    'Keep the furniture, layout, flooring, lighting and camera angle the same. Only change the paint colours.',
    '',
    ...lines,
    '',
    light ? `The main window faces ${light}, so show the colours in that kind of daylight.` : null,
    'Colours on screen are approximate, so treat the hex codes as a guide to the named paints.',
  ].filter(l => l !== null).join('\n')
}

// Shares the photo and prompt through the phone's share sheet (AI apps
// appear there when installed). Returns 'shared', 'cancelled' or 'unsupported'.
export async function sharePhotoWithPrompt(file, prompt) {
  const data = { files: [file], text: prompt, title: 'My room in a new paint scheme' }
  if (!navigator.share || !navigator.canShare?.(data)) return 'unsupported'
  try { await navigator.share(data); return 'shared' }
  catch (e) { return e?.name === 'AbortError' ? 'cancelled' : 'unsupported' }
}
