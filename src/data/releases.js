// The app's version history, newest first. Every change raises the version by 0.01
// (1.99 is followed by 2.00). VERSION is shown in the footer; Settings lists the history under "What's new?".
export const RELEASES = [
  { version: '2.02', date: '12 Dec 2026', changes: [
    'Small fixes behind the scenes.',
  ] },
  { version: '2.01', date: '12 Dec 2026', changes: [
    'Small fixes behind the scenes.',
  ] },
  { version: '2.00', date: '12 Dec 2026', changes: [
    'Small fixes behind the scenes.',
  ] },
  { version: '1.99', date: '12 Dec 2026', changes: [
    'Behind the scenes: a review of the site\'s wording and code, ready for decisions.',
  ] },
  { version: '1.98', date: '12 Dec 2026', changes: [
    'Removed the note about AI development tools from the footer, About page and shared scheme image.',
  ] },
  { version: '1.97', date: '12 Dec 2026', changes: [
    'Examples always start with the Tetradic colour-wheel method. Rework then tries the others in turn.',
  ] },
  { version: '1.96', date: '12 Dec 2026', changes: [
    'Tidy-up: removed old files the app no longer uses. Nothing changes on screen.',
  ] },
  { version: '1.95', date: '12 Dec 2026', changes: [
    'New brands: Mylands, Coat, Edward Bulmer and Zoffany. If you\'ve visited before, they\'re switched on for you.',
  ] },
  { version: '1.94', date: '12 Dec 2026', changes: [
    'Removed the compare feature (the Compare button and tray).',
  ] },
  { version: '1.93', date: '12 Dec 2026', changes: [
    'Farrow & Ball: added Scotch Blue, an archive colour (303 colours now). If Farrow & Ball is missing for you, check Settings → Your brands.',
  ] },
  { version: '1.92', date: '11 Dec 2026', changes: [
    'On phones the logo shows the drip with the three words stacked beside it.',
  ] },
  { version: '1.91', date: '11 Dec 2026', changes: [
    'Find similar scrolls so the whole list is in view.',
  ] },
  { version: '1.90', date: '11 Dec 2026', changes: [
    'Pages with the fan deck open scrolled to the fan.',
  ] },
  { version: '1.89', date: '11 Dec 2026', changes: [
    'Clicking the page behind the colour details closes them.',
  ] },
  { version: '1.88', date: '11 Dec 2026', changes: [
    'On computers, each scheme colour\'s buttons are behind one menu button, so the colours stay clear.',
  ] },
  { version: '1.87', date: '11 Dec 2026', changes: [
    'The colour strip under Rework now shows on computers too.',
  ] },
  { version: '1.86', date: '11 Dec 2026', changes: [
    'Window frames can be tuned, and made lighter or darker, like any other colour.',
  ] },
  { version: '1.85', date: '11 Dec 2026', changes: [
    'Settings no longer has an expert mode.',
  ] },
  { version: '1.84', date: '11 Dec 2026', changes: [
    '"Take a card" is now "Take card".',
  ] },
  { version: '1.83', date: '11 Dec 2026', changes: [
    'The footer note now starts "Practical tip".',
  ] },
  { version: '1.82', date: '11 Dec 2026', changes: [
    'The 60-30-10 note under the scheme is gone.',
  ] },
  { version: '1.81', date: '11 Dec 2026', changes: [
    'Version numbers go up by 0.01 with every change.',
    'Settings has a "What\'s new?" list of every version.',
  ] },
  { version: '1.80', date: '11 Dec 2026', changes: [
    'Step 1 asks one question, with colour-family tiles; the rest is under More options.',
    'Room questions have an obvious Skip.',
    'Tap a scheme colour to change it, make it lighter or darker, or keep it.',
    'Plain square colour cards; Tune, Compare and Take a card are in the details.',
    'The scheme ends with a one-sentence summary and big Save and Share buttons.',
    'A footer with About, Finishes, Privacy and Contact.',
    'Tips are one line of help text, one at a time.',
    'A new logo, book-style headings, square buttons and thin lines.',
    'An Explore page, piles you can reorder and a one-page PDF.',
  ] },
]

export const VERSION = RELEASES[0].version
