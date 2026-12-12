// Shared helpers for the app tests: render the whole app at an address, and find common parts of the page.
import { vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../src/app/App.jsx'

export const HAGUE = 'Details for Hague Blue, Farrow & Ball'

export function renderApp({ hash = '', primerDone = true, mainId, orientation, keeping = 'yes' } = {}) {
  if (keeping) localStorage.setItem('pc-keeping', keeping)
  if (primerDone) localStorage.setItem('pc-primer', 'done')
  if (mainId) localStorage.setItem('pc-main', mainId)
  if (orientation) localStorage.setItem('pc-orientation', orientation)
  history.replaceState(null, '', `/${hash}`)
  const user = userEvent.setup()
  return { user, ...render(<App />) }
}

export const progress = () => screen.getByRole('navigation', { name: 'Progress' })
export const goStep = (user, name) => user.click(within(progress()).getByRole('button', { name }))
// Room questions are asked one at a time; click Next until the wanted one shows.
export async function toQuestion(user, heading) {
  for (let i = 0; i < 3 && !screen.queryByRole('heading', { name: heading }); i++) {
    await user.click(screen.getByRole('button', { name: /^(Next|Skip)/ }))
  }
}
export const toKeeping = (user) => toQuestion(user, /Are you keeping anything/)

// Step 1 keeps today's colour, the fan deck, filters and sort under More options.
export const openMore = (user) => user.click(screen.getByRole('button', { name: 'More options' }))
export const heading = (name) => screen.getByRole('heading', { name, level: 1 })
export const schemeBar = () => screen.getByLabelText('60-30-10 scheme')
export const mainWall = () => schemeBar().querySelector('[aria-label$="Change, shade or keep"]')
// Tap a scheme tile, then choose Change colour.
export async function changeTile(user, tile) {
  await user.click(tile)
  await user.click(screen.getByRole('button', { name: 'Change colour' }))
}

// Pretend the phone can share pictures: canvases draw nothing, and navigator.share is a mock.
// Returns the mock; each call's first argument is { files, title, text }. Call stopSharing() after.
export function mockSharing() {
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => { t[k] = v; return true } })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(cb => cb(new Blob(['png'], { type: 'image/png' })))
  const share = vi.fn().mockResolvedValue()
  Object.assign(navigator, { canShare: () => true, share })
  return share
}

export function stopSharing() {
  delete navigator.canShare
  delete navigator.share
}
