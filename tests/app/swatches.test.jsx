// Swatches: saved cards, piles and saved schemes.
import { describe, test, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import App from '../../src/app/App.jsx'
import { HAGUE, renderApp, heading, changeTile, mockSharing, stopSharing } from './helpers.jsx'

describe('wallet (saved schemes)', () => {
  const cards = () => screen.queryAllByRole('listitem').filter(li => li.hasAttribute('data-scheme'))
  const names = () => cards().map(c => within(c).getByRole('heading').textContent)
  const goWallet = async (user) => {
    await user.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name: /^Swatches/ }))
    await user.click(screen.getByRole('tab', { name: /^Schemes/ }))
  }
  const menu = async (user, name, item) => {
    await user.click(screen.getByRole('button', { name: `Options for ${name}` }))
    await user.click(screen.getByRole('menuitem', { name: item }))
  }

  test('empty wallet points you at building a scheme', async () => {
    const { user } = renderApp({ hash: '#saved', mainId: 'farrow-ball-hague-blue' })
    expect(screen.getByRole('tab', { name: /^Cards/ })).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('tab', { name: /^Schemes/ }))
    expect(screen.getByRole('tab', { name: /^Schemes/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('No schemes yet.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Build a scheme' }))
    expect(heading('Your scheme')).toBeInTheDocument()
  })

  test('Save scheme names it after the room and colour, and View opens the wallet', async () => {
    localStorage.setItem('pc-roomtype', 'Living room')
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Save scheme' }))
    expect(screen.getByRole('status', { name: 'Message' })).toHaveTextContent('Saved to Schemes in Swatches as Living room – Hague Blue')
    await user.click(within(screen.getByRole('status', { name: 'Message' })).getByRole('button', { name: 'View' }))
    expect(heading('Swatches')).toBeInTheDocument()
    expect(names()).toEqual(['Living room – Hague Blue'])
    expect(cards()[0]).toHaveTextContent('Living room')
    expect(within(cards()[0]).getByRole('button', { name: /^Open Living room – Hague Blue: Walls 60% Hague Blue/ })).toBeInTheDocument()
    expect(cards()[0].querySelectorAll('.strip i')).toHaveLength(7)
    expect(within(cards()[0]).queryByRole('button', { name: /^Move / })).toBeNull()
  })

  test('once saved, the scheme page offers Update saved scheme and Save as new', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Save scheme' }))
    expect(screen.queryByRole('button', { name: 'Save scheme' })).toBeNull()
    await user.click(screen.getAllByRole('button', { name: 'Remove fabrics' })[0])
    await user.click(screen.getByRole('button', { name: 'Update saved scheme' }))
    expect(JSON.parse(localStorage.getItem('pc-saved'))).toHaveLength(1)
    expect(JSON.parse(localStorage.getItem('pc-saved'))[0].sections).toHaveLength(6)
    await user.click(screen.getByRole('button', { name: 'Save as new' }))
    const saved = JSON.parse(localStorage.getItem('pc-saved'))
    expect(saved.map(x => x.name)).toEqual(['My room – Hague Blue', 'My room – Hague Blue 2'])
  })

  test('Undo after Update saved scheme restores the old colours', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Save scheme' }))
    await user.click(screen.getAllByRole('button', { name: 'Remove fabrics' })[0])
    await user.click(screen.getByRole('button', { name: 'Update saved scheme' }))
    await user.click(within(screen.getByRole('status', { name: 'Message' })).getByRole('button', { name: 'Undo' }))
    expect(JSON.parse(localStorage.getItem('pc-saved'))[0].sections).toHaveLength(7)
  })

  test('rename with Enter, Cancel keeps the old name, blank names are ignored', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Save scheme' }))
    await goWallet(user)
    await menu(user, 'My room – Hague Blue', 'Rename')
    await user.clear(screen.getByLabelText('Scheme name'))
    await user.type(screen.getByLabelText('Scheme name'), 'Living room blues{Enter}')
    expect(names()).toEqual(['Living room blues'])

    await menu(user, 'Living room blues', 'Rename')
    await user.clear(screen.getByLabelText('Scheme name'))
    await user.type(screen.getByLabelText('Scheme name'), 'Nope')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(names()).toEqual(['Living room blues'])

    await menu(user, 'Living room blues', 'Rename')
    await user.clear(screen.getByLabelText('Scheme name'))
    await user.click(screen.getByRole('button', { name: 'Save name' }))
    expect(names()).toEqual(['Living room blues'])
  })

  test('saved in the browser and still there after reload', async () => {
    const { user, unmount } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Save scheme' }))
    expect(JSON.parse(localStorage.getItem('pc-saved'))[0]).toMatchObject({ name: 'My room – Hague Blue', mainId: 'farrow-ball-hague-blue' })
    unmount()
    history.replaceState(null, '', '/#saved')
    render(<App />)
    await user.click(screen.getByRole('tab', { name: /^Schemes/ }))
    expect(names()).toEqual(['My room – Hague Blue'])
  })

  test('opening a scheme restores it, including removed sections and swaps', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getAllByRole('button', { name: 'Remove windows' })[0])
    await changeTile(user, screen.getByRole('button', { name: /Floor: .*Change, shade or keep/ }))
    await user.click(within(screen.getByRole('region', { name: 'Common wood floors' })).getByRole('button', { name: /^Walnut/ }))
    await user.click(screen.getByRole('button', { name: 'Save scheme' }))
    const savedNames = [...container.querySelectorAll('[data-role] button > strong')].map(s => s.textContent)

    await user.click(screen.getByRole('button', { name: 'Add windows back' }))
    await goWallet(user)
    await user.click(within(cards()[0]).getByText(/Walnut/)) // anywhere on the card opens it
    expect(heading('Your scheme')).toBeInTheDocument()
    expect([...container.querySelectorAll('[data-role] button > strong')].map(s => s.textContent)).toEqual(savedNames)
    expect(savedNames).toContain('Walnut')
    expect(screen.getByRole('button', { name: 'Update saved scheme' })).toBeInTheDocument()
  })

  test('duplicate, reorder and delete with Undo', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Save scheme' }))
    await goWallet(user)
    await menu(user, 'My room – Hague Blue', 'Duplicate')
    expect(names()).toEqual(['My room – Hague Blue', 'My room – Hague Blue copy'])

    await menu(user, 'My room – Hague Blue copy', 'Move up')
    expect(names()).toEqual(['My room – Hague Blue copy', 'My room – Hague Blue'])
    await menu(user, 'My room – Hague Blue copy', 'Move down')
    expect(names()).toEqual(['My room – Hague Blue', 'My room – Hague Blue copy'])

    await menu(user, 'My room – Hague Blue', 'Delete')
    expect(names()).toEqual(['My room – Hague Blue copy'])
    expect(JSON.parse(localStorage.getItem('pc-saved'))).toHaveLength(1)
    await user.click(within(screen.getByRole('status', { name: 'Message' })).getByRole('button', { name: 'Undo' }))
    expect(names()).toEqual(['My room – Hague Blue', 'My room – Hague Blue copy'])
  })

  test('a saved scheme shares on WhatsApp without opening it', async () => {
    const share = mockSharing()
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Save scheme' }))
    await goWallet(user)
    await user.click(screen.getByRole('button', { name: 'Share My room – Hague Blue on WhatsApp' }))
    expect(share).toHaveBeenCalledTimes(1)
    expect(share.mock.calls[0][0]).toMatchObject({ title: 'My room – Hague Blue' })
    expect(share.mock.calls[0][0].files[0].name).toBe('paint-scheme.png')
    expect(heading('Swatches')).toBeInTheDocument()
    stopSharing()
  })

  test('Settings no longer has a saved schemes section', () => {
    renderApp({ hash: '#settings', mainId: 'farrow-ball-hague-blue' })
    expect(screen.queryByRole('heading', { name: 'Saved schemes' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'New scheme from current' })).toBeNull()
  })
})

describe('swatch book', () => {
  const take = async (user, query, name) => {
    await user.clear(screen.getByLabelText('What colour are you thinking of?'))
    await user.type(screen.getByLabelText('What colour are you thinking of?'), query)
    await user.click(screen.getByRole('button', { name: new RegExp(`^Details for ${name},`) }))
    await user.click(screen.getByRole('button', { name: `Take card of ${name}` }))
    await user.click(screen.getByRole('button', { name: 'Close' }))
  }
  const openBook = async (user) => {
    await user.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name: /^Swatches/ }))
    await user.click(screen.getByRole('tab', { name: /^Cards/ }))
  }
  const bookNames = (container) => [...container.querySelectorAll('[data-card] strong')].map(s => s.textContent)
  const menu = async (user, name, item) => {
    await user.click(screen.getByRole('button', { name: `Options for ${name}` }))
    await user.click(screen.getByRole('menuitem', { name: item }))
  }

  test('piles move up and down with the arrows and the pile menu', async () => {
    const { user, container } = renderApp()
    await take(user, 'Hague', 'Hague Blue')
    await openBook(user)
    const order = () => [...container.querySelectorAll('[data-pile]:not([data-pile=""]) h3')].map(h => h.textContent.replace(/\d+ cards?|No cards/, '').trim())
    expect(order()[0]).toMatch(/^Kitchen/)
    expect(screen.queryByRole('button', { name: 'Move Kitchen up' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Move Kitchen down' }))
    expect(order()[0]).toMatch(/^Master bedroom/)
    await user.click(screen.getByRole('button', { name: 'Pile options for Kitchen' }))
    await user.click(screen.getByRole('menuitem', { name: 'Move pile up' }))
    expect(order()[0]).toMatch(/^Kitchen/)
  })

  test('empty swatch book invites you to pick up cards', async () => {
    const { user } = renderApp({ hash: '#saved' })
    await user.click(screen.getByRole('tab', { name: /^Cards/ }))
    expect(screen.getByText(/No swatches yet/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Browse colours' }))
    expect(heading('A colour you like')).toBeInTheDocument()
  })

  test('colours saved with the old Save button move in as loose cards', async () => {
    localStorage.setItem('pc-favourites', JSON.stringify(['farrow-ball-hague-blue', 'farrow-ball-pigeon']))
    const { user, container } = renderApp({ hash: '#saved' })
    await user.click(screen.getByRole('tab', { name: /^Cards/ }))
    expect(bookNames(container)).toEqual(['Hague Blue', 'Pigeon'])
    expect(screen.getByRole('button', { name: 'Swatches (2)' })).toBeInTheDocument()
  })

  test('cards show their brand, open details, and can be shown full screen', async () => {
    const { user, container } = renderApp()
    await take(user, 'Hague', 'Hague Blue')
    await openBook(user)
    expect(container.querySelector('[data-card]')).toHaveTextContent('Farrow & Ball')
    await user.click(screen.getByRole('button', { name: 'Details for Hague Blue, Farrow & Ball' }))
    expect(screen.getByRole('dialog', { name: 'Colour inspector' })).toHaveTextContent('Hague Blue')
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await menu(user, 'Hague Blue', 'Show full screen')
    expect(container.querySelector('[data-testid="fullscreen"]')).toBeInTheDocument()
  })

  test('piles: add, move cards in, rename, and delete keeps the cards', async () => {
    const { user, container } = renderApp()
    await take(user, 'Hague', 'Hague Blue')
    await take(user, 'Pigeon', 'Pigeon')
    await openBook(user)
    await user.type(screen.getByLabelText('New pile name'), 'Bedroom')
    await user.click(screen.getByRole('button', { name: 'Add pile' }))
    const bedroom = () => screen.getByRole('region', { name: /^Bedroom/ })
    expect(within(bedroom()).getByText(/No cards here yet/)).toBeInTheDocument()
    await menu(user, 'Pigeon', 'Move to Bedroom')
    expect(within(bedroom()).getByText('Pigeon')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: /^Loose cards/ })).getByText('Hague Blue')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Pile options for Bedroom' }))
    await user.click(screen.getByRole('menuitem', { name: 'Rename pile' }))
    await user.clear(screen.getByLabelText('Pile name'))
    await user.type(screen.getByLabelText('Pile name'), 'Main bedroom{Enter}')
    expect(screen.getByRole('region', { name: /^Main bedroom/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Pile options for Main bedroom' }))
    await user.click(screen.getByRole('menuitem', { name: 'Delete pile' }))
    expect(screen.queryByRole('region', { name: /^Main bedroom/ })).toBeNull()
    expect(bookNames(container)).toEqual(['Hague Blue', 'Pigeon'])
  })

  test('reorder with the menu and the arrow keys; remove with Undo', async () => {
    const { user, container } = renderApp()
    await take(user, 'Hague', 'Hague Blue')
    await take(user, 'Pigeon', 'Pigeon')
    await openBook(user)
    await menu(user, 'Pigeon', 'Move up')
    expect(bookNames(container)).toEqual(['Pigeon', 'Hague Blue'])
    screen.getByRole('button', { name: 'Move Pigeon' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(bookNames(container)).toEqual(['Hague Blue', 'Pigeon'])
    await user.click(screen.getByRole('button', { name: 'Remove Hague Blue' }))
    expect(bookNames(container)).toEqual(['Pigeon'])
    await user.click(within(screen.getByRole('status', { name: 'Message' })).getByRole('button', { name: 'Undo' }))
    expect(bookNames(container)).toEqual(['Hague Blue', 'Pigeon'])
  })

  test('lay out a scheme from chosen cards: first is the main walls, the rest are locked in', async () => {
    const { user } = renderApp()
    await take(user, 'Hague', 'Hague Blue')
    await take(user, 'Pigeon', 'Pigeon')
    await take(user, 'Setting Plaster', 'Setting Plaster')
    await openBook(user)
    await user.click(screen.getByRole('button', { name: 'Lay out a scheme from these cards' }))
    expect(screen.getByRole('button', { name: 'Lay out scheme' })).toBeDisabled()
    await user.click(screen.getByRole('checkbox', { name: 'Choose Pigeon, Farrow & Ball' }))
    await user.click(screen.getByRole('checkbox', { name: 'Choose Setting Plaster, Farrow & Ball' }))
    await user.click(screen.getByRole('button', { name: 'Lay out scheme (2)' }))
    expect(heading('Your scheme')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Walls 60%: Pigeon/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Other walls 30%: Setting Plaster/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Unlock other walls 30%' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('Take card from the colour details panel', async () => {
    const { user } = renderApp()
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    await user.click(screen.getByRole('button', { name: HAGUE }))
    const dialog = screen.getByRole('dialog', { name: 'Colour inspector' })
    await user.click(within(dialog).getByRole('button', { name: 'Take card of Hague Blue' }))
    expect(within(dialog).getByRole('button', { name: 'Put back Hague Blue' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('a pile and each card can be shared on WhatsApp', async () => {
    const share = mockSharing()
    localStorage.setItem('pc-favourites', JSON.stringify(['farrow-ball-hague-blue', 'farrow-ball-pigeon']))
    const { user } = renderApp({ hash: '#saved' })
    await user.click(screen.getByRole('tab', { name: /^Cards/ }))
    await user.click(screen.getByRole('button', { name: 'Share Your cards on WhatsApp' }))
    expect(share.mock.calls[0][0]).toMatchObject({ title: 'Your cards' })

    await menu(user, 'Hague Blue', 'Share on WhatsApp')
    expect(share.mock.calls[1][0].title).toMatch(/^Hague Blue, Farrow & Ball/)
    expect(share.mock.calls[1][0].files[0].name).toBe('hague-blue.png')
    stopSharing()
  })

  test('the colour details have Share on WhatsApp', async () => {
    const share = mockSharing()
    localStorage.setItem('pc-favourites', JSON.stringify(['farrow-ball-hague-blue']))
    const { user } = renderApp({ hash: '#saved' })
    await user.click(screen.getByRole('tab', { name: /^Cards/ }))
    await user.click(screen.getByRole('button', { name: 'Details for Hague Blue, Farrow & Ball' }))
    await user.click(within(screen.getByRole('dialog', { name: 'Colour inspector' })).getByRole('button', { name: 'Share on WhatsApp' }))
    expect(share.mock.calls[0][0].files[0].name).toBe('hague-blue.png')
    stopSharing()
  })
})
