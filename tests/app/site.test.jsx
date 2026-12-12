// The rest of the site: settings, brands, About, the footer, What's new and page addresses.
import { describe, test, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../src/app/App.jsx'
import { BRANDS, PAINTS } from '../../src/data/paints.js'
import { NOTABLE_RELEASES, VERSION } from '../../src/data/releases.js'
import { HAGUE, renderApp, openMore, heading } from './helpers.jsx'

describe('other pages', () => {
  test('scheme without a paint asks you to choose one', () => {
    renderApp({ hash: '#scheme' })
    expect(screen.getByText(/Choose a paint first/)).toBeInTheDocument()
  })

  test('explore without a paint asks you to choose one', () => {
    renderApp({ hash: '#explore' })
    expect(heading('Choose a colour first')).toBeInTheDocument()
  })

  test('colour wall sorts light to dark', async () => {
    const { user, container } = renderApp({ hash: '#wall' })
    await user.click(screen.getByRole('button', { name: 'Light to dark' }))
    const lightest = [...PAINTS].sort((a, b) => b.lab[0] - a.lab[0])[0]
    expect(container.querySelector('.wall button')).toHaveTextContent(lightest.name)
  }, 20000) // The wall draws every paint, which is slow in jsdom.

  test('Through the house has been removed', () => {
    renderApp({ hash: '#house', mainId: 'farrow-ball-hague-blue' })
    expect(heading('Page not found')).toBeInTheDocument()
  })

  test('Settings has no expert mode', () => {
    renderApp({ hash: '#settings' })
    expect(screen.queryByLabelText('Expert mode')).toBeNull()
  })

  test('unknown address shows Page not found with a way back', async () => {
    const { user } = renderApp({ hash: '#does-not-exist' })
    expect(heading('Page not found')).toBeInTheDocument()
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Find a colour' }))
    expect(heading('A colour you like')).toBeInTheDocument()
    expect(location.hash).toBe('#colour')
  })
})

describe('removed features', () => {
  test('the colour details panel no longer has an Instagram panel', async () => {
    const { user } = renderApp()
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    await user.click(screen.getByRole('button', { name: HAGUE }))
    const dialog = screen.getByRole('dialog', { name: 'Colour inspector' })
    expect(within(dialog).queryByText(/Instagram/)).toBeNull()
  })

  test('old data from removed features is cleared from the browser', () => {
    for (const key of ['pc-recent', 'pc-compare', 'pc-insta']) localStorage.setItem(key, '["x"]')
    localStorage.setItem('pc-favourites', JSON.stringify(['farrow-ball-hague-blue']))
    renderApp()
    for (const key of ['pc-recent', 'pc-compare', 'pc-insta', 'pc-favourites']) expect(localStorage.getItem(key)).toBeNull()
    expect(JSON.parse(localStorage.getItem('pc-swatchbook')).cards).toEqual([{ id: 'farrow-ball-hague-blue', pile: null }])
  })
})

describe('review fixes', () => {
  test('Undo on the toast really undoes taking a card', async () => {
    const { user } = renderApp()
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    await user.click(screen.getByRole('button', { name: HAGUE }))
    await user.click(screen.getByRole('button', { name: 'Take card of Hague Blue' }))
    expect(JSON.parse(localStorage.getItem('pc-swatchbook')).cards).toHaveLength(1)
    await user.click(within(screen.getByRole('status', { name: 'Message' })).getByRole('button', { name: 'Undo' }))
    expect(JSON.parse(localStorage.getItem('pc-swatchbook')).cards).toHaveLength(0)
    expect(screen.getByRole('status', { name: 'Message' })).toBeEmptyDOMElement()
  })

  test('Undo after Save scheme removes the new saved scheme', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Save scheme' }))
    expect(JSON.parse(localStorage.getItem('pc-saved'))).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(JSON.parse(localStorage.getItem('pc-saved'))).toHaveLength(0)
  })

  test('the app still works when the browser refuses to save', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Quota exceeded', 'QuotaExceededError') })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new DOMException('Denied', 'SecurityError') })
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Start' }))
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    await user.click(screen.getByRole('button', { name: HAGUE }))
    await user.click(screen.getByRole('button', { name: 'Take card of Hague Blue' }))
    expect(screen.getByRole('status', { name: 'Message' })).toHaveTextContent('Hague Blue is in your swatches')
  })

  test('the colour details panel takes focus, keeps Tab inside and gives focus back', async () => {
    const { user } = renderApp()
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    const opener = screen.getByRole('button', { name: HAGUE })
    await user.click(opener)
    const dialog = screen.getByRole('dialog', { name: 'Colour inspector' })
    expect(dialog).toContainElement(document.activeElement)
    for (let i = 0; i < 40; i++) await user.tab()
    expect(dialog).toContainElement(document.activeElement)
    await user.keyboard('{Escape}')
    expect(opener).toHaveFocus()
  })
})

describe('settings and about', () => {
  test('reset all data warns first, then clears everything saved', async () => {
    localStorage.setItem('pc-swatchbook', JSON.stringify({ cards: [{ id: 'farrow-ball-hague-blue', pile: null }], piles: [] }))
    localStorage.setItem('other-site-key', 'keep me')
    const reload = vi.fn()
    const original = window.location
    const { user } = renderApp({ hash: '#settings', mainId: 'farrow-ball-hague-blue' })
    try {
      await user.click(screen.getByRole('button', { name: 'Reset all data' }))
      expect(screen.getByRole('alert')).toHaveTextContent('all your saved colours will be lost')
      expect(localStorage.getItem('pc-swatchbook')).not.toBeNull()
      await user.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(screen.queryByRole('alert')).toBeNull()
      await user.click(screen.getByRole('button', { name: 'Reset all data' }))
      Object.defineProperty(window, 'location', { configurable: true, value: { hash: '#settings', reload } })
      await user.click(screen.getByRole('button', { name: 'Yes, delete everything' }))
      expect(localStorage.getItem('pc-swatchbook')).toBeNull()
      expect(localStorage.getItem('pc-main')).toBeNull()
      expect(localStorage.getItem('other-site-key')).toBe('keep me')
      expect(reload).toHaveBeenCalled()
    } finally {
      Object.defineProperty(window, 'location', { configurable: true, value: original })
    }
  })

  test('about page explains the site and gives a contact email', () => {
    renderApp({ hash: '#about' })
    expect(screen.getByText(/non-commercial website/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'edgwatson1@gmail.com' })).toHaveAttribute('href', 'mailto:edgwatson1@gmail.com')
  })
})

describe('your brands (settings)', () => {
  test('a returning visitor gets brands added since their last visit', () => {
    const before = ['dulux', 'crown', 'johnstones', 'valspar', 'farrow-ball', 'little-greene', 'lick']
    localStorage.setItem('pc-my-brands', JSON.stringify(before.filter(id => id !== 'dulux')))
    localStorage.setItem('pc-brands', JSON.stringify(before))
    renderApp({ hash: '#settings' })
    const yours = within(screen.getByRole('group', { name: 'Your brands' }))
    for (const name of ['Mylands', 'Coat', 'Edward Bulmer', 'Zoffany']) expect(yours.getByRole('checkbox', { name })).toBeChecked()
    expect(yours.getByRole('checkbox', { name: 'Dulux' })).not.toBeChecked()
    expect(JSON.parse(localStorage.getItem('pc-brands'))).toContain('zoffany')
  })

  test('unticked brands disappear from the filters and the colour list', async () => {
    const { user, unmount } = renderApp({ hash: '#settings' })
    const yours = within(screen.getByRole('group', { name: 'Your brands' }))
    await user.click(yours.getByRole('checkbox', { name: 'Dulux' }))
    await user.click(yours.getByRole('checkbox', { name: 'Crown' }))
    expect(JSON.parse(localStorage.getItem('pc-my-brands'))).not.toContain('dulux')
    unmount()
    const { user: u2 } = renderApp({ hash: '#colour' })
    await openMore(u2)
    await u2.click(screen.getByRole('button', { name: /^Filters/ }))
    expect(screen.queryByRole('checkbox', { name: 'Dulux' })).toBeNull()
    expect(screen.getByRole('checkbox', { name: 'Little Greene' })).toBeInTheDocument()
    const shown = PAINTS.filter(p => p.brand !== 'dulux' && p.brand !== 'crown').length
    expect(screen.getByText(`${shown} colours`)).toBeInTheDocument()
  })

  test('the last brand cannot be unticked, and Show all brands brings them back', async () => {
    localStorage.setItem('pc-my-brands', JSON.stringify(['lick']))
    localStorage.setItem('pc-seen-brands', JSON.stringify(BRANDS.map(b => b.id)))
    const { user } = renderApp({ hash: '#settings' })
    const yours = within(screen.getByRole('group', { name: 'Your brands' }))
    expect(yours.getByRole('checkbox', { name: 'Lick' })).toBeDisabled()
    await user.click(yours.getByRole('button', { name: 'Show all brands' }))
    expect(yours.getByRole('checkbox', { name: 'Dulux' })).toBeChecked()
  })
})

describe('addresses', () => {
  test('an address that names a built-in object property is not a page', () => {
    localStorage.setItem('pc-primer', 'done')
    window.location.hash = '#toString'
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    window.location.hash = ''
  })
})

describe('footer', () => {
  test('four columns, and Privacy opens the About page', async () => {
    const { user } = renderApp({ hash: '#colour' })
    const footer = screen.getByRole('navigation', { name: 'Footer' })
    const titles = within(footer).getAllByRole('heading').map(h => h.textContent)
    expect(titles).toEqual(['About', 'Finishes', 'Privacy', 'Contact'])

    await user.click(within(footer).getByRole('button', { name: 'Privacy' }))
    expect(heading('About')).toBeInTheDocument()
    expect(document.getElementById('privacy')).toHaveTextContent('Privacy')
  })
})

describe("what's new", () => {
  test('Settings lists the versions with visible changes, and the footer shows the latest version', () => {
    renderApp({ hash: '#settings' })
    const history = screen.getByRole('region', { name: 'Version history' })
    const versions = within(history).getAllByRole('heading', { level: 3 }).map(h => h.textContent)
    expect(versions).toEqual(NOTABLE_RELEASES.map(r => `Version ${r.version}`))
    expect(screen.getByRole('contentinfo')).toHaveTextContent(`Version ${VERSION}`)
  })
})
