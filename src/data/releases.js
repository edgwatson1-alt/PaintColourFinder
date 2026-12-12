// The app's version history, newest first. Every change raises the version by 0.01
// (1.99 is followed by 2.00). VERSION is shown in the footer; Settings lists the history under "What's new?".
// Write changes as a visitor would notice them. A version with nothing to notice has no changes,
// and What's new leaves it out.
export const RELEASES = [
  { version: '2.15', changes: [
    'Share on WhatsApp for each pile of cards, each saved scheme and each colour.',
  ] },
  { version: '2.14', changes: [
    'Saved schemes show all their colours side by side, so you can see the whole scheme at a glance.',
    'Tap anywhere on a saved scheme to open it.',
  ] },
  { version: '2.13', changes: [
    'The smiling paint tin logo is back.',
  ] },
  { version: '2.12', changes: [
    'Rework now starts with the Bold mix.',
  ] },
  { version: '2.11', changes: [
    'The warning before deleting all your data is now bright red, so it\'s hard to miss.',
  ] },
  { version: '2.10', changes: [
    'A simpler footer.',
  ] },
  { version: '2.09', changes: [] },
  { version: '2.08', changes: [
    'Shorter, simpler explanations of colour mixes, light and paint finishes.',
  ] },
  { version: '2.07', changes: [
    'Colour mixes have friendlier names, like Neighbouring colours and Bold mix, and Rework explains its choices in everyday words.',
  ] },
  { version: '2.06', changes: [
    'Scheme colours are less cluttered: the ? button on each one has gone.',
  ] },
  { version: '2.05', changes: [
    'Clearer wording on the colour wall and a few other pages.',
  ] },
  { version: '2.04', changes: [
    'Colour names and brands are separated by a comma, so they read more naturally.',
  ] },
  { version: '2.03', changes: [
    'The "What\'s new?" list is easier to read.',
  ] },
  { version: '2.02', changes: [] },
  { version: '2.01', changes: [] },
  { version: '2.00', changes: [] },
  { version: '1.99', changes: [] },
  { version: '1.98', changes: [
    'A shorter footer and About page.',
  ] },
  { version: '1.97', changes: [
    'Examples now open with a bolder mix of colours. Press Rework to see other mixes.',
  ] },
  { version: '1.96', changes: [] },
  { version: '1.95', changes: [
    'Four new brands: Mylands, Coat, Edward Bulmer and Zoffany. If you\'ve been here before, they\'re already switched on.',
  ] },
  { version: '1.94', changes: [
    'The Compare button has gone.',
  ] },
  { version: '1.93', changes: [
    'Farrow & Ball now includes Scotch Blue.',
  ] },
  { version: '1.92', changes: [
    'A tidier logo on phones.',
  ] },
  { version: '1.91', changes: [
    'Find similar now scrolls down so you can see all the matches.',
  ] },
  { version: '1.90', changes: [
    'Pages with the fan deck open with the fan in view.',
  ] },
  { version: '1.89', changes: [
    'On computers, clicking outside the colour details closes them.',
  ] },
  { version: '1.88', changes: [
    'On computers, the buttons on each scheme colour are tucked behind one menu, so the colours are easier to see.',
  ] },
  { version: '1.87', changes: [
    'The colour strip under Rework now shows on computers as well as phones.',
  ] },
  { version: '1.86', changes: [
    'You can fine-tune window frames, or make them lighter or darker, like any other colour.',
  ] },
  { version: '1.85', changes: [
    'Settings is simpler: expert mode has gone.',
  ] },
  { version: '1.84', changes: [
    '"Take a card" is now just "Take card".',
  ] },
  { version: '1.83', changes: [
    'Clearer advice in the footer about trying real paint samples.',
  ] },
  { version: '1.82', changes: [
    'Removed a note about colour proportions from under the scheme.',
  ] },
  { version: '1.81', changes: [
    'This "What\'s new?" list.',
  ] },
  { version: '1.80', changes: [
    'A simpler start: one question, with colour families to pick from.',
    'Each room question has its own screen, with a clear Skip.',
    'Tap a scheme colour to change it, make it lighter or darker, or keep it.',
    'Cleaner colour cards. Tap a colour to see its details.',
    'Each scheme ends with a short summary and big Save and Share buttons.',
    'A new footer with About, Finishes, Privacy and Contact.',
    'Shorter help text, one tip at a time.',
    'A fresh look: a new logo, classic headings and simpler buttons.',
    'A new Explore page for browsing colours.',
    'Piles of swatches can be put in any order.',
    'Print or save your scheme on a single A4 page.',
  ] },
]

export const VERSION = RELEASES[0].version

// The versions worth listing under "What's new?": those with something a visitor would notice.
export const NOTABLE_RELEASES = RELEASES.filter(r => r.changes.length > 0)
