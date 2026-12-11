import { describe, test, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../src/app/App.jsx'
import { PAINTS } from '../../src/data/paints.js'


const HAGUE = 'Details for Hague Blue, Farrow & Ball'

function renderApp({ hash = '', primerDone = true, mainId, orientation, keeping = 'yes' } = {}) {
  if (keeping) localStorage.setItem('pc-keeping', keeping)
  if (primerDone) localStorage.setItem('pc-primer', 'done')
  if (mainId) localStorage.setItem('pc-main', mainId)
  if (orientation) localStorage.setItem('pc-orientation', orientation)
  history.replaceState(null, '', `/${hash}`)
  const user = userEvent.setup()
  return { user, ...render(<App />) }
}

const progress = () => screen.getByRole('navigation', { name: 'Progress' })
const goStep = (user, name) => user.click(within(progress()).getByRole('button', { name }))
// Room questions are asked one at a time; click Next until the wanted one shows.
async function toQuestion(user, heading) {
  for (let i = 0; i < 3 && !screen.queryByRole('heading', { name: heading }); i++) {
    await user.click(screen.getByRole('button', { name: /^(Next|Skip)/ }))
  }
}
const toKeeping = (user) => toQuestion(user, /Are you keeping anything/)

// Step 1 keeps today's colour, the fan deck, filters and sort under More options.
const openMore = (user) => user.click(screen.getByRole('button', { name: 'More options' }))
const heading = (name) => screen.getByRole('heading', { name, level: 1 })
const schemeBar = () => screen.getByLabelText('60-30-10 scheme')
const mainWall = () => schemeBar().querySelector('[aria-label$="Change, shade or keep"]')
// Tap a scheme tile, then choose Change colour.
async function changeTile(user, tile) {
  await user.click(tile)
  await user.click(screen.getByRole('button', { name: 'Change colour' }))
}

describe('primer', () => {
  test('first visit shows the primer and Start opens colour search', async () => {
    const { user } = renderApp({ primerDone: false })
    expect(screen.getByText('Find a colour scheme that feels like home')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(heading('A colour you like')).toBeInTheDocument()
    expect(localStorage.getItem('pc-primer')).toBe('done')
  })

  test('See an example from the primer goes straight to the example scheme', async () => {
    const { user } = renderApp({ primerDone: false })
    await user.click(screen.getByRole('button', { name: 'See an example' }))
    expect(heading('Example room scheme')).toBeInTheDocument()
    expect(mainWall()).toHaveTextContent('Hague Blue')
  })
})

describe('finding a colour', () => {
  test('search by name narrows the grid', async () => {
    const { user } = renderApp()
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    expect(screen.getByText('1 colours')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: HAGUE })).toBeInTheDocument()
  })

  test('search ignores spacing and punctuation in codes', async () => {
    const { user } = renderApp()
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'no30')
    expect(screen.getByRole('button', { name: HAGUE })).toBeInTheDocument()
  })

  test('no matches shows an empty state that Clear filters resets', async () => {
    const { user } = renderApp()
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'zzzz-no-such-paint')
    expect(screen.getByText('No colours match these filters.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.getByText(`${PAINTS.length} colours`)).toBeInTheDocument()
  })

  test('unticking a brand removes its paints', async () => {
    const { user } = renderApp()
    expect(screen.queryByRole('checkbox', { name: 'Farrow & Ball' })).toBeNull()
    await openMore(user)
    await user.click(screen.getByRole('button', { name: /^Filters/ }))
    await user.click(screen.getByRole('checkbox', { name: 'Farrow & Ball' }))
    expect(screen.getByRole('button', { name: /^Filters \(1\)/ })).toHaveAttribute('aria-expanded', 'true')
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    expect(screen.queryByRole('button', { name: HAGUE })).not.toBeInTheDocument()
  })

  test('first-visit tips show one at a time, once each', async () => {
    const { user, unmount } = renderApp()
    expect(screen.getByRole('note', { name: 'Tip' })).toHaveTextContent('More options for today')
    await user.click(screen.getByRole('button', { name: 'Hide tip' }))
    expect(screen.getByRole('note', { name: 'Tip' })).toHaveTextContent('Take card to keep it in your swatches')
    await user.click(screen.getByRole('button', { name: 'Hide tip' }))
    expect(screen.queryByRole('note', { name: 'Tip' })).toBeNull()
    unmount()
    renderApp()
    expect(screen.queryByRole('note', { name: 'Tip' })).toBeNull()
  })

  test('opening More options also dismisses its tip', async () => {
    const { user } = renderApp()
    await openMore(user)
    expect(screen.queryByText(/More options for/)).toBeNull()
    await user.click(screen.getByRole('button', { name: /^Filters/ }))
    expect(screen.getByRole('checkbox', { name: 'Farrow & Ball' })).toBeInTheDocument()
  })

  test('the scheme page explains swapping, then locking, then rework', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const tip = () => screen.getByRole('note', { name: 'Tip' })
    expect(tip()).toHaveTextContent('tap a colour to change it')
    await user.click(screen.getByRole('button', { name: 'Hide tip' }))
    expect(tip()).toHaveTextContent('padlock')
    await user.click(screen.getByRole('button', { name: 'Hide tip' }))
    expect(tip()).toHaveTextContent('Locked colours stay as they are')
    await user.click(screen.getByRole('button', { name: 'Hide tip' }))
    expect(screen.queryByRole('note', { name: 'Tip' })).toBeNull()
  })

  test('family filter shows only that family', async () => {
    const { user } = renderApp()
    await user.click(within(screen.getByLabelText('Colour families')).getByRole('button', { name: 'Blue' }))
    const blues = PAINTS.filter(p => p.family === 'blue').length
    expect(screen.getByText(`${blues} colours`)).toBeInTheDocument()
  })

  test('Take card puts the paint in the swatch book, tags the chip and counts it in the menu', async () => {
    const { user } = renderApp()
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    await user.click(screen.getByRole('button', { name: HAGUE }))
    await user.click(screen.getByRole('button', { name: 'Take card of Hague Blue' }))
    expect(screen.getByRole('status', { name: 'Message' })).toHaveTextContent('Hague Blue is in your swatches')
    expect(screen.getByRole('button', { name: 'Put back Hague Blue' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('In your swatches')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Swatches (1)' })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('pc-swatchbook')).cards).toEqual([{ id: 'farrow-ball-hague-blue', pile: null }])
  })

  test('Put back removes the card, and Undo puts it back', async () => {
    const { user } = renderApp()
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    await user.click(screen.getByRole('button', { name: HAGUE }))
    await user.click(screen.getByRole('button', { name: 'Take card of Hague Blue' }))
    await user.click(screen.getByRole('button', { name: 'Put back Hague Blue' }))
    expect(screen.getByRole('status', { name: 'Message' })).toHaveTextContent('Hague Blue put back')
    expect(JSON.parse(localStorage.getItem('pc-swatchbook')).cards).toEqual([])
    await user.click(within(screen.getByRole('status', { name: 'Message' })).getByRole('button', { name: 'Undo' }))
    expect(screen.getByRole('button', { name: 'Put back Hague Blue' })).toBeInTheDocument()
  })
})

describe('full journey', () => {
  test('colour → room → scheme → explore', async () => {
    const { user } = renderApp()

    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    await user.click(screen.getByRole('button', { name: HAGUE }))
    await user.click(screen.getByRole('button', { name: 'Use in scheme' }))

    expect(heading('Your room')).toBeInTheDocument()
    expect(screen.getByText('Question 1 of 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Skip this question' }))
    expect(screen.getByRole('heading', { name: 'Which way does the main window face?' })).toHaveFocus()
    await user.click(screen.getByRole('radio', { name: 'North-facing' }))
    // Answering moves straight on; the daylight advice stays on the answer's summary line.
    expect(screen.getByRole('heading', { name: /Are you keeping anything/ })).toHaveFocus()
    expect(screen.getByText(/Window faces:/).closest('li')).toHaveTextContent(/North.*Cool, diffuse light/)

    await user.click(screen.getByRole('button', { name: 'Add floor' }))
    const picker = screen.getByRole('dialog', { name: 'Closest colour for your floor' })
    await user.type(within(picker).getByLabelText('Filter colours'), 'Natural Hessian')
    await user.click(within(picker).getByRole('button', { name: /Natural Hessian/ }))
    expect(screen.queryByRole('dialog', { name: /Closest colour/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Natural Hessian \(Dulux\)/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'See my scheme' }))
    expect(heading('Your scheme')).toBeInTheDocument()
    expect(schemeBar().querySelectorAll('[data-role]')).toHaveLength(7)
    expect(mainWall()).toHaveTextContent('Hague Blue')
    expect(screen.queryByRole('button', { name: 'Get another example' })).not.toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Explore more colours' })[0])
    expect(heading('Explore more colours')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Monochromatic' })).toBeInTheDocument()
    expect(location.hash).toBe('#explore')
  })

  test('choices persist across a reload', async () => {
    const { user, unmount } = renderApp()
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    await user.click(screen.getByRole('button', { name: HAGUE }))
    await user.click(screen.getByRole('button', { name: 'Use in scheme' }))
    await toQuestion(user, /main window face/)
    await user.click(screen.getByRole('radio', { name: 'South-facing' }))
    unmount()

    history.replaceState(null, '', '/#scheme')
    render(<App />)
    expect(mainWall()).toHaveTextContent('Hague Blue')
    expect(screen.getByText('South-facing.')).toBeInTheDocument()
  })
})

describe('example scheme', () => {
  test('Get another example picks a different paint and stays in example mode', async () => {
    const { user } = renderApp()
    await user.click(screen.getByRole('button', { name: 'See an example' }))
    expect(mainWall()).toHaveTextContent('Hague Blue')

    vi.spyOn(Math, 'random').mockReturnValue(0)
    await user.click(screen.getByRole('button', { name: 'Get another example' }))

    expect(heading('Example room scheme')).toBeInTheDocument()
    expect(mainWall()).not.toHaveTextContent('Hague Blue')

    // Same random value again: must still move off the paint now showing.
    const previous = mainWall().textContent
    await user.click(screen.getByRole('button', { name: 'Get another example' }))
    expect(mainWall().textContent).not.toBe(previous)
  })

  test('each click gives a new paint', async () => {
    const { user } = renderApp()
    await user.click(screen.getByRole('button', { name: 'See an example' }))
    const seen = new Set([mainWall().textContent])
    for (let i = 0; i < 3; i++) {
      const before = mainWall().textContent
      await user.click(screen.getByRole('button', { name: 'Get another example' }))
      expect(mainWall().textContent).not.toBe(before)
      seen.add(mainWall().textContent)
    }
    expect(seen.size).toBeGreaterThan(1)
  })

  test('no paint appears in two sections across many examples', async () => {
    const { user, container } = renderApp()
    await user.click(screen.getByRole('button', { name: 'See an example' }))
    for (let i = 0; i < 15; i++) {
      const swatches = [...container.querySelectorAll('[data-role]')]
      expect(swatches).toHaveLength(7)
      const colours = swatches.map(b => b.style.background)
      const names = swatches.map(b => b.querySelector('strong').textContent)
      expect(new Set(colours).size, `colours: ${names.join(', ')}`).toBe(7)
      expect(new Set(names).size, `names: ${names.join(', ')}`).toBe(7)
      await user.click(screen.getByRole('button', { name: 'Get another example' }))
    }
  })

  test('choosing your own paint leaves example mode', async () => {
    const { user } = renderApp()
    await user.click(screen.getByRole('button', { name: 'See an example' }))
    await changeTile(user, mainWall())
    await user.type(screen.getByLabelText('Filter colours'), 'Red 03')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Red 03/ }))
    expect(mainWall()).toHaveTextContent('Red 03')
    expect(heading('Your scheme')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Get another example' })).not.toBeInTheDocument()
  })
})

describe('scheme sections are all different', () => {
  const sectionsFor = (container) => [...container.querySelectorAll('[data-role]')]

  // Every hand-checked paint, and a spread of the large high-street ranges.
  test.each(PAINTS.filter((p, i) => ['farrow-ball', 'little-greene', 'lick'].includes(p.brand) ? i % 3 === 0 : i % 40 === 0).map(p => [p.id]))('main paint %s', (id) => {
    const { container } = renderApp({ hash: '#scheme', mainId: id })
    const swatches = sectionsFor(container)
    expect(swatches).toHaveLength(7)
    expect(new Set(swatches.map(b => b.style.background)).size).toBe(7)
  })

  test('still distinct when only one brand is selected', () => {
    localStorage.setItem('pc-brands', JSON.stringify(['lick']))
    const { container } = renderApp({ hash: '#scheme', mainId: 'lick-red-03' })
    const swatches = sectionsFor(container)
    expect(new Set(swatches.map(b => b.style.background)).size).toBe(swatches.length)
  })
})

describe('things you are keeping', () => {
  test('offers windows, sofas and other furniture', async () => {
    const { user } = renderApp({ hash: '#room', mainId: 'farrow-ball-hague-blue' })
    await toKeeping(user)
    for (const label of ['Add floor', 'Add window frames', 'Add sofa', 'Add armchair', 'Add curtains', 'Add other furniture']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
    }
  })

  test('the picker lists every paint on the site, whatever brands are selected', async () => {
    localStorage.setItem('pc-brands', JSON.stringify(['lick']))
    const { user } = renderApp({ hash: '#room', mainId: 'lick-red-03' })
    await toKeeping(user)
    await user.click(screen.getByRole('button', { name: 'Add sofa' }))
    const picker = screen.getByRole('dialog', { name: 'Closest colour for your sofa' })
    expect(within(picker).getByRole('button', { name: `Show more colours (${PAINTS.length - 120} more)` })).toBeInTheDocument()
    await user.type(within(picker).getByLabelText('Filter colours'), 'Dulux')
    expect(within(picker).getAllByRole('button', { name: /Dulux/ }).length).toBeGreaterThan(50)
  })

  test('Cancel and Escape close the picker without adding anything', async () => {
    const { user } = renderApp({ hash: '#room', mainId: 'farrow-ball-hague-blue' })
    await toKeeping(user)
    await user.click(screen.getByRole('button', { name: 'Add window frames' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: 'Add rug' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText(/Nothing kept yet/)).toBeInTheDocument()
  })

  test('a kept floor colour becomes the scheme floor', async () => {
    const { user, container } = renderApp({ hash: '#room', mainId: 'farrow-ball-hague-blue' })
    await toKeeping(user)
    await user.click(screen.getByRole('button', { name: 'Add floor' }))
    await user.type(within(screen.getByRole('dialog')).getByLabelText('Filter colours'), 'Pointing')
    await user.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: /Pointing/ })[0])
    await user.click(within(progress()).getByRole('button', { name: /Scheme/ }))
    const floor = [...container.querySelectorAll('[data-role]')][4]
    expect(floor).toHaveTextContent('Floor')
    expect(floor.style.background).not.toBe('rgb(184, 154, 115)') // not the default oak
  })
})

describe('swapping scheme colours', () => {
  test('tapping a tile offers Change colour, Lighter, Darker and Keep this one', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const accent = screen.getByRole('button', { name: /Accent 10%: .*Change, shade or keep/ })
    await user.click(accent)
    const choices = screen.getByRole('group', { name: 'Choices for accent 10%' })
    expect(within(choices).getAllByRole('button').map(b => b.textContent)).toEqual(['Change colour', 'Lighter', 'Darker', 'Keep this one', 'Preview', 'Tune', 'Remove'])

    await user.click(within(choices).getByRole('button', { name: 'Keep this one' }))
    expect(screen.queryByRole('group', { name: 'Choices for accent 10%' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Unlock accent 10%' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(accent)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('group', { name: 'Choices for accent 10%' })).toBeNull()
  })

  test.each([['Floor', 4], ['Fabrics', 5]])('swapping %s replaces that section only', async (role, index) => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const bar = () => [...container.querySelectorAll('[data-role]')]
    const before = bar().map(b => b.querySelector('strong').textContent)

    await changeTile(user, bar()[index].querySelector('[aria-label$="Change, shade or keep"]'))
    const picker = screen.getByRole('dialog', { name: `Swap ${role.toLowerCase()} colour` })
    const choice = [...picker.querySelectorAll('.grid button:not(:disabled)')]
      .find(b => !before.includes(b.querySelector('span').textContent))
    const chosen = choice.querySelector('span').textContent
    await user.click(choice)

    const after = bar().map(b => b.querySelector('strong').textContent)
    expect(after[index]).toBe(chosen)
    expect(after[0]).toBe(before[0])
    expect(new Set(bar().map(b => b.style.background)).size).toBe(7)
  })

  test('paints already used in the scheme cannot be picked', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await changeTile(user, [...container.querySelectorAll('[data-role]')][5].querySelector('[aria-label$="Change, shade or keep"]'))
    await user.type(screen.getByLabelText('Filter colours'), 'Hague')
    const disabled = [...screen.getByRole('dialog').querySelectorAll('.grid button:disabled')]
      .map(b => b.querySelector('span').textContent)
    expect(disabled).toContain('Hague Blue')
  })

  test('swaps are dropped when the main paint changes', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await changeTile(user, screen.getByRole('button', { name: /Floor: .*Change, shade or keep/ }))
    const first = screen.getByRole('dialog').querySelector('.grid button:not(:disabled)')
    await user.click(first)
    const swapped = [...container.querySelectorAll('[data-role]')][4].querySelector('strong').textContent

    await goStep(user, /Colour/)
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Red 03')
    await user.click(screen.getByRole('button', { name: /Details for Red 03/ }))
    await user.click(screen.getByRole('button', { name: 'Use in scheme' }))
    await user.click(within(progress()).getByRole('button', { name: /Scheme/ }))
    expect([...container.querySelectorAll('[data-role]')][4].querySelector('strong').textContent).not.toBe(swapped)
  })
})

describe('windows and removing sections', () => {
  const tiles = (container) => [...container.querySelectorAll('[data-role]')]
  const roleNames = (container) => tiles(container).map(t => t.querySelector('button > span').textContent)

  test('Windows sits next to Floor and Fabrics', () => {
    const { container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    expect(roleNames(container)).toEqual(['Walls 60%', 'Other walls 30%', 'Accent 10%', 'Woodwork', 'Floor', 'Fabrics', 'Windows'])
  })

  test('every unlocked card can be removed; the main walls and locked cards cannot', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    for (const role of ['floor', 'fabrics', 'windows', 'other walls 30%', 'accent 10%', 'woodwork']) {
      expect(screen.getAllByRole('button', { name: `Remove ${role}` })).toHaveLength(1)
    }
    expect(screen.queryByRole('button', { name: 'Remove walls 60%' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Lock accent 10%' }))
    expect(screen.queryByRole('button', { name: 'Remove accent 10%' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Remove other walls 30%' }))
    expect(screen.queryByRole('button', { name: /^Other walls 30%:/ })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Add other walls 30% back' }))
    expect(screen.getByRole('button', { name: /^Other walls 30%:/ })).toBeInTheDocument()
  })

  test('Tune on a scheme card tunes that colour and pins the result', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const accentName = () => container.querySelector('[data-role="accent"] strong').textContent
    const L = (name) => PAINTS.find(p => p.name === name).lab[0]
    const before = accentName()
    await user.click(screen.getByRole('button', { name: 'Tune accent 10% colour' }))
    const tuner = screen.getByRole('dialog', { name: 'Tune accent 10%' })
    await user.click(within(tuner).getByRole('button', { name: /Lighter/ }))
    await user.click(within(tuner).getByRole('button', { name: /Lighter/ }))
    await user.click(within(tuner).getByRole('button', { name: 'Use for accent 10%' }))
    expect(screen.queryByRole('dialog', { name: 'Tune accent 10%' })).toBeNull()
    expect(L(accentName())).toBeGreaterThan(L(before))
  })

  test.each(['floor', 'fabrics', 'windows'])('bin removes %s from the scheme, and it can be added back', async (role) => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const label = role[0].toUpperCase() + role.slice(1)
    await user.click(screen.getAllByRole('button', { name: `Remove ${role}` })[0])

    expect(roleNames(container)).not.toContain(label)
    expect(tiles(container)).toHaveLength(6)
    expect(container.querySelector('.scheme-table')).toBeNull()
    expect(JSON.parse(localStorage.getItem('pc-removed'))).toContain(role === 'fabrics' ? 'textile' : role === 'windows' ? 'window' : 'floor')

    await user.click(screen.getByRole('button', { name: `Add ${role} back` }))
    expect(roleNames(container)).toContain(label)
  })

  test('removing all three leaves the four paint sections', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    for (const role of ['floor', 'fabrics', 'windows']) await user.click(screen.getAllByRole('button', { name: `Remove ${role}` })[0])
    expect(roleNames(container)).toEqual(['Walls 60%', 'Other walls 30%', 'Accent 10%', 'Woodwork'])
  })

  test('a kept window frame colour becomes the Windows section', async () => {
    const { user, container } = renderApp({ hash: '#room', mainId: 'farrow-ball-hague-blue' })
    await toKeeping(user)
    await user.click(screen.getByRole('button', { name: 'Add window frames' }))
    const picker = screen.getByRole('dialog')
    await user.type(within(picker).getByLabelText('Filter colours'), 'Railings')
    await user.click(within(picker).getAllByRole('button', { name: /^Railings/ })[0])
    await user.click(within(progress()).getByRole('button', { name: /Scheme/ }))
    expect(tiles(container)[6]).toHaveStyle({ background: PAINTS.find(p => p.id === 'farrow-ball-railings').hex })
  })
})

describe('wood floor palette', () => {
  test('floor swap shows common wood colours first', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await changeTile(user, screen.getByRole('button', { name: /Floor: .*Change, shade or keep/ }))
    const woods = screen.getByRole('region', { name: 'Common wood floors' })
    expect(within(woods).getByRole('button', { name: /Walnut/ })).toBeInTheDocument()
    expect(within(woods).getAllByRole('button').length).toBeGreaterThanOrEqual(15)
  })

  test.each([['Fabrics', /Fabrics: .*Change, shade or keep/], ['Windows', /Windows: .*Change, shade or keep/]])('%s swap has no wood palette', async (_, name) => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await changeTile(user, screen.getByRole('button', { name }))
    expect(screen.queryByRole('region', { name: 'Common wood floors' })).not.toBeInTheDocument()
  })

  test('keeping-list pickers have no wood palette', async () => {
    const { user } = renderApp({ hash: '#room', mainId: 'farrow-ball-hague-blue' })
    await toKeeping(user)
    await user.click(screen.getByRole('button', { name: 'Add floor' }))
    expect(screen.queryByRole('region', { name: 'Common wood floors' })).not.toBeInTheDocument()
  })

  test('choosing a wood sets the floor', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await changeTile(user, screen.getByRole('button', { name: /Floor: .*Change, shade or keep/ }))
    await user.click(within(screen.getByRole('region', { name: 'Common wood floors' })).getByRole('button', { name: /^Dark walnut/ }))
    expect(container.querySelectorAll('[data-role]')[4]).toHaveTextContent('Dark walnut')
  })
})

describe('explore more colours', () => {
  const sections = (container) => [...container.querySelectorAll('section section')].map(s => ({
    name: s.querySelector('h3').textContent,
    paints: [...s.querySelectorAll('article strong')].map(n => n.textContent),
  }))

  test('sections are not all the same colours', () => {
    const { container } = renderApp({ hash: '#explore', mainId: 'farrow-ball-hague-blue' })
    const s = sections(container)
    expect(s).toHaveLength(6)
    const distinct = new Set(s.map(x => x.paints.join('|')))
    expect(distinct.size).toBeGreaterThanOrEqual(4)
    s.forEach(x => {
      expect(x.paints.length).toBe(3)
      expect(new Set(x.paints).size).toBe(3)
      expect(x.paints).not.toContain('Hague Blue')
    })
  })

  test('Back button returns to the scheme', async () => {
    const { user } = renderApp({ hash: '#explore', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Back to your scheme' }))
    expect(heading('Your scheme')).toBeInTheDocument()
    expect(location.hash).toBe('#scheme')
  })

  test('Back button says example scheme in example mode', async () => {
    const { user } = renderApp()
    await user.click(screen.getByRole('button', { name: 'See an example' }))
    await user.click(screen.getAllByRole('button', { name: 'Explore more colours' })[0])
    await user.click(screen.getByRole('button', { name: 'Back to example scheme' }))
    expect(heading('Example room scheme')).toBeInTheDocument()
  })
})

describe('share on WhatsApp', () => {
  test('button is on the scheme page and shares a PNG of the visible sections', async () => {
    const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => { t[k] = v; return true } })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(cb => cb(new Blob(['png'], { type: 'image/png' })))
    const share = vi.fn().mockResolvedValue()
    Object.assign(navigator, { canShare: () => true, share })

    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getAllByRole('button', { name: 'Remove windows' })[0])
    await user.click(screen.getByRole('button', { name: 'Share on WhatsApp' }))

    expect(share).toHaveBeenCalledTimes(1)
    const [{ files, title }] = share.mock.calls[0]
    expect(files[0].type).toBe('image/png')
    expect(files[0].name).toBe('paint-scheme.png')
    expect(title).toBe('My paint scheme')
    delete navigator.canShare
    delete navigator.share
  })

  test('the scheme ends with a one-sentence summary, then Save and Share', () => {
    renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    expect(screen.getByText(/^Hague Blue walls, with .+ on the other walls and an? .+ accent/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save scheme' })).toHaveClass('primary')
    expect(screen.getByRole('button', { name: 'Share on WhatsApp' })).toBeInTheDocument()
  })
})

describe('example brand mode', () => {
  const brandsInScheme = (container) =>
    new Set([...container.querySelectorAll('[data-role]')].slice(0, 4).map(t => t.dataset.brand))

  test('defaults to one brand for every paint section', async () => {
    const { user, container } = renderApp()
    await user.click(screen.getByRole('button', { name: 'See an example' }))
    expect(screen.getByRole('button', { name: 'Same brand' })).toHaveAttribute('aria-pressed', 'true')
    expect(brandsInScheme(container)).toEqual(new Set(['farrow-ball']))
  })

  test('stays one brand across Get another example', async () => {
    const { user, container } = renderApp()
    await user.click(screen.getByRole('button', { name: 'See an example' }))
    for (let i = 0; i < 5; i++) {
      await user.click(screen.getByRole('button', { name: 'Get another example' }))
      expect(brandsInScheme(container).size).toBe(1)
    }
  })

  test('Mix brands allows other brands', async () => {
    const { user, container } = renderApp()
    await user.click(screen.getByRole('button', { name: 'See an example' }))
    await user.click(screen.getByRole('button', { name: 'Mix brands' }))
    expect(screen.getByRole('button', { name: 'Mix brands' })).toHaveAttribute('aria-pressed', 'true')
    expect(brandsInScheme(container).size).toBeGreaterThan(1)
  })
})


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
    expect(cards()[0].querySelectorAll('.stack i')).toHaveLength(5)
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
    await user.click(screen.getByRole('button', { name: /^Open My room – Hague Blue/ }))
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
    screen.getByRole('button', { name: 'Move My room – Hague Blue copy' }).focus()
    await user.keyboard('{ArrowDown}')
    expect(names()).toEqual(['My room – Hague Blue', 'My room – Hague Blue copy'])

    await menu(user, 'My room – Hague Blue', 'Delete')
    expect(names()).toEqual(['My room – Hague Blue copy'])
    expect(JSON.parse(localStorage.getItem('pc-saved'))).toHaveLength(1)
    await user.click(within(screen.getByRole('status', { name: 'Message' })).getByRole('button', { name: 'Undo' }))
    expect(names()).toEqual(['My room – Hague Blue', 'My room – Hague Blue copy'])
  })

  test('Settings no longer has a saved schemes section', () => {
    renderApp({ hash: '#settings', mainId: 'farrow-ball-hague-blue' })
    expect(screen.queryByRole('heading', { name: 'Saved schemes' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'New scheme from current' })).toBeNull()
  })
})

describe('explore page', () => {
  test('Explore in the nav opens the fan deck and search on their own, without the wizard', async () => {
    const { user } = renderApp({ mainId: 'farrow-ball-hague-blue', hash: '#scheme' })
    await user.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name: 'Explore' }))
    expect(heading('Explore colours')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Progress' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Next step' })).toBeNull()
    expect(screen.getByLabelText('What colour are you thinking of?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Fan deck' }))
    expect(screen.getByRole('group', { name: /Fan deck of paint colours/ })).toBeInTheDocument()
  })
})

describe('your colour bar', () => {
  test('tapping your colour opens its card, in the fan deck view too', async () => {
    const { user } = renderApp({ mainId: 'farrow-ball-hague-blue' })
    await openMore(user)
    await user.click(screen.getByRole('button', { name: 'Fan deck' }))
    await user.click(screen.getByRole('button', { name: 'Your colour: Hague Blue. See its details' }))
    const panel = screen.getByRole('dialog', { name: 'Colour inspector' })
    expect(within(panel).getByRole('heading', { level: 2 }).textContent).toBe('Hague Blue')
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
})

describe('room type and kitchen cabinets', () => {
  const roleNames = (container) => [...container.querySelectorAll('[data-role] button > span')].map(s => s.textContent)

  test('room page offers room types, one at a time', async () => {
    const { user } = renderApp({ hash: '#room', mainId: 'farrow-ball-hague-blue' })
    const group = screen.getByRole('group', { name: 'Room type' })
    for (const t of ['Kitchen', 'Bedroom', 'Living room', 'Bathroom']) expect(within(group).getByRole('button', { name: t })).toBeInTheDocument()
    await user.click(within(group).getByRole('button', { name: 'Bedroom' }))
    await user.click(screen.getByRole('button', { name: 'Change room' }))
    const again = screen.getByRole('group', { name: 'Room type' })
    expect(within(again).getByRole('button', { name: 'Bedroom' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(within(again).getByRole('button', { name: 'Kitchen' }))
    expect(screen.getByText(/Room:/).closest('li')).toHaveTextContent(/Kitchen.*cabinets/)
    expect(localStorage.getItem('pc-roomtype')).toBe('Kitchen')
  })

  test('Kitchen adds a Cabinets section; other rooms do not', async () => {
    const { user, container } = renderApp({ hash: '#room', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Bedroom' }))
    await user.click(within(progress()).getByRole('button', { name: /Scheme/ }))
    expect(roleNames(container)).not.toContain('Cabinets')

    await user.click(within(progress()).getByRole('button', { name: /Room/ }))
    await user.click(screen.getByRole('button', { name: 'Kitchen' }))
    await user.click(within(progress()).getByRole('button', { name: /Scheme/ }))
    expect(roleNames(container)).toContain('Cabinets')
    expect(new Set([...container.querySelectorAll('[data-role]')].map(t => t.style.background)).size).toBe(8)
  })

  test('cabinets can be swapped and removed', async () => {
    localStorage.setItem('pc-roomtype', 'Kitchen')
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await changeTile(user, screen.getByRole('button', { name: /Cabinets: .*Change, shade or keep/ }))
    await user.type(screen.getByLabelText('Filter colours'), 'Evergreen Echo')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Evergreen Echo/ }))
    expect(container.querySelector('[data-role]:last-child')).toHaveTextContent('Evergreen Echo')
    await user.click(screen.getAllByRole('button', { name: 'Remove cabinets' })[0])
    expect(roleNames(container)).not.toContain('Cabinets')
  })

  test('kept cabinets fix the Cabinets colour', async () => {
    localStorage.setItem('pc-roomtype', 'Kitchen')
    localStorage.setItem('pc-kept', JSON.stringify([{ name: 'Cabinets', kind: 'cabinets', hex: '#53665A', lab: [41.3, -9.3, 4.4], matchName: 'Evergreen Echo (Crown)' }]))
    const { container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    expect(container.querySelector('[data-role]:last-child')).toHaveStyle({ background: '#53665A' })
  })
})

describe('rework around what you are keeping', () => {
  const paintNames = (container) => [...container.querySelectorAll('[data-role] button > strong')].map(s => s.textContent)

  test('each rework uses the next colour-wheel method, and undo restores the scheme', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const before = paintNames(container)
    const seen = []
    for (let i = 0; i < 3; i++) {
      await user.click(screen.getByRole('button', { name: i ? `Try the next method (${i + 1} of 6)` : 'Rework unlocked colours' }))
      seen.push(screen.getAllByRole('note').find(n => /Method \d of 6/.test(n.textContent)).querySelector('strong').textContent)
      expect(paintNames(container)[0]).toBe('Hague Blue')
    }
    expect(seen).toEqual(['Method 1 of 6: Monochromatic.', 'Method 2 of 6: Analogous.', 'Method 3 of 6: Complementary.'])
    const note = screen.getAllByRole('note').find(n => /Method 3 of 6/.test(n.textContent))
    expect(note).toHaveTextContent(/Other walls 30%:/)
    expect(note).toHaveTextContent(/Locked, so unchanged|Nothing is locked/)
    await user.click(screen.getByRole('button', { name: 'Undo rework' }))
    expect(paintNames(container)).toEqual(before)
  })

  test('locked colours survive a rework; unlocked ones can change', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const before = paintNames(container)
    await user.click(screen.getByRole('button', { name: 'Lock other walls 30%' }))
    expect(screen.getByRole('button', { name: 'Unlock other walls 30%' })).toHaveAttribute('aria-pressed', 'true')
    for (let i = 0; i < 3; i++) await user.click(screen.getByRole('button', { name: /Rework unlocked colours|Try the next method/ }))
    const after = paintNames(container)
    expect(after[1]).toBe(before[1])
    expect(after.slice(2, 4)).not.toEqual(before.slice(2, 4))
  })

  test('swapping a colour locks it', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await changeTile(user, screen.getByRole('button', { name: /Accent 10%: .*Change, shade or keep/ }))
    await user.type(screen.getByLabelText('Filter colours'), 'Evergreen Echo')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Evergreen Echo/ }))
    expect(screen.getByRole('button', { name: 'Unlock accent 10%' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Rework unlocked colours' }))
    expect(screen.getByRole('button', { name: /Accent 10%: Evergreen Echo/ })).toBeInTheDocument()
  })

  test('the main colour and kept items start locked, and can be unlocked', async () => {
    localStorage.setItem('pc-kept', JSON.stringify([{ name: 'Floor', kind: 'floor', hex: '#C9A27A', lab: [69.3, 7.3, 24.5], matchName: 'Beech' }]))
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const main = screen.getByRole('button', { name: 'Unlock walls 60%' })
    expect(main).toHaveAttribute('aria-pressed', 'true')
    expect(main).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Unlock floor' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(main)
    expect(screen.getByRole('button', { name: 'Lock walls 60%' })).toHaveAttribute('aria-pressed', 'false')
    await user.click(screen.getByRole('button', { name: 'Lock walls 60%' }))
    expect(screen.getByRole('button', { name: 'Unlock walls 60%' })).toBeInTheDocument()
  })

  test('unlocked main walls change on a rework, and the rest is built around them', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Unlock walls 60%' }))
    await user.click(screen.getByRole('button', { name: 'Rework unlocked colours' }))
    const after = paintNames(container)
    expect(after[0]).not.toBe('Hague Blue')
    expect(new Set(after).size).toBe(after.length)
    await user.click(screen.getByRole('button', { name: 'Undo rework' }))
    expect(paintNames(container)[0]).toBe('Hague Blue')
  })

  test('each scheme colour has a Preview button that opens its details', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Preview Hague Blue' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Hague Blue')
  })

  test('Shade lighter then Shade darker comes back to the same colour', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Preview Hague Blue' }))
    const heading = () => within(screen.getByRole('dialog')).getByRole('heading', { level: 2 }).textContent
    await user.click(screen.getByRole('button', { name: 'Shade lighter than Hague Blue' }))
    const lighter = heading()
    expect(lighter).not.toBe('Hague Blue')
    await user.click(screen.getByRole('button', { name: `Shade darker than ${lighter}` }))
    expect(heading()).toBe('Hague Blue')
    await user.click(screen.getByRole('button', { name: 'Shade lighter than Hague Blue' }))
    expect(heading()).toBe(lighter)
  })

  test('the scheme strip shows every colour, and tapping one opens its details', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const strip = screen.getByRole('group', { name: 'Your scheme at a glance' })
    expect(within(strip).getAllByRole('button')).toHaveLength(container.querySelectorAll('[data-role]').length)
    await user.click(within(strip).getByRole('button', { name: 'Hague Blue, walls 60%' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Hague Blue')
  })

  test('swapping the main colour keeps locked colours', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Lock woodwork' }))
    const woodwork = screen.getByRole('button', { name: /^Woodwork: / }).getAttribute('aria-label')
    await changeTile(user, screen.getByRole('button', { name: /Walls 60%: .*Change, shade or keep/ }))
    await user.type(screen.getByLabelText('Filter colours'), 'Red 03')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Red 03/ }))
    expect(screen.getByRole('button', { name: /Walls 60%: Red 03/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Woodwork: / })).toHaveAttribute('aria-label', woodwork)
  })

  test('re-picks the paint sections around kept items, keeps main and fixed items, and can be undone', async () => {
    localStorage.setItem('pc-kept', JSON.stringify([
      { name: 'Sofa', kind: 'sofa', hex: '#B76B51', lab: [53.4, 27.6, 27.3], matchName: 'Terracotta Dream (Dulux)' },
      { name: 'Floor', kind: 'floor', hex: '#C9A27A', lab: [69.3, 7.3, 24.5], matchName: 'Beech' },
    ]))
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const before = paintNames(container)

    await user.click(screen.getByRole('button', { name: 'Rework unlocked colours' }))
    const after = paintNames(container)
    expect(after[0]).toBe('Hague Blue')            // main wall stays
    expect(after[4]).toBe(before[4])               // kept floor stays
    expect(after[2]).not.toBe(before[2])           // accent now echoes the terracotta sofa
    expect(after.slice(1, 4)).not.toEqual(before.slice(1, 4))
    expect(new Set([...container.querySelectorAll('[data-role]')].map(t => t.style.background)).size).toBe(7)
    expect(screen.getAllByRole('note').find(n => /Method \d of 6/.test(n.textContent))).toHaveTextContent('Sofa (Terracotta Dream (Dulux))')

    await user.click(screen.getByRole('button', { name: 'Undo rework' }))
    expect(paintNames(container)).toEqual(before)
  })

  test('a swapped floor is locked and survives a rework', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await changeTile(user, screen.getByRole('button', { name: /Floor: .*Change, shade or keep/ }))
    await user.click(within(screen.getByRole('region', { name: 'Common wood floors' })).getByRole('button', { name: /^Walnut/ }))
    await user.click(screen.getByRole('button', { name: 'Rework unlocked colours' }))
    expect(screen.getByRole('button', { name: /^Floor: Walnut/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Unlock floor' })).toBeInTheDocument()
  })
})

describe('explore tooltips', () => {
  test('each relationship title has an info tooltip explaining it', () => {
    renderApp({ hash: '#explore', mainId: 'farrow-ball-hague-blue' })
    for (const name of ['Monochromatic', 'Analogous', 'Complementary', 'Split-complementary', 'Triadic', 'Tetradic']) {
      const button = screen.getByRole('button', { name: `About ${name}` })
      const tip = document.getElementById(button.getAttribute('aria-describedby'))
      expect(tip).toHaveAttribute('role', 'tooltip')
      expect(tip.textContent.length).toBeGreaterThan(120)
      expect(button).toHaveAccessibleDescription(tip.textContent)
    }
  })

  test('tapping toggles the tooltip open', async () => {
    const { user } = renderApp({ hash: '#explore', mainId: 'farrow-ball-hague-blue' })
    const button = screen.getByRole('button', { name: 'About Complementary' })
    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })
})

describe('inspector', () => {
  test('Find similar shows 4 from this brand and 4 from other brands', async () => {
    const { user } = renderApp()
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    await user.click(screen.getByRole('button', { name: HAGUE }))

    const dialog = screen.getByRole('dialog', { name: 'Colour inspector' })
    await user.click(within(dialog).getByRole('button', { name: 'Find similar' }))
    expect(within(dialog).getByRole('heading', { name: 'Find similar' })).toBeInTheDocument()

    const same = within(dialog).getByRole('region', { name: 'From Farrow & Ball' })
    const other = within(dialog).getByRole('region', { name: 'From other brands' })
    const sameButtons = within(same).getAllByRole('button'), otherButtons = within(other).getAllByRole('button')
    expect(sameButtons).toHaveLength(4)
    expect(otherButtons).toHaveLength(4)
    sameButtons.forEach(b => expect(b).toHaveTextContent('Farrow & Ball'))
    sameButtons.forEach(b => expect(b).not.toHaveTextContent(/^Hague Blue/))
    otherButtons.forEach(b => expect(b).not.toHaveTextContent('Farrow & Ball'))
  })

  test('Escape closes full screen first, then the inspector', async () => {
    const { user, container } = renderApp()
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    await user.click(screen.getByRole('button', { name: HAGUE }))
    await user.click(screen.getByRole('button', { name: 'Show full screen' }))
    expect(container.querySelector('[data-testid="fullscreen"]')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(container.querySelector('[data-testid="fullscreen"]')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Colour inspector' })).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Colour inspector' })).not.toBeInTheDocument()
  })

  test('Close button closes the inspector', async () => {
    const { user } = renderApp()
    await user.click(screen.getAllByRole('button', { name: /^Details for / })[0])
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('compare tray', () => {
  test('adds paints, caps at four, and clears', async () => {
    const { user, container } = renderApp()
    const cards = screen.getAllByRole('button', { name: /^Details for / }).slice(0, 5)
    for (const card of cards) {
      await user.click(card)
      await user.click(screen.getByRole('button', { name: 'Compare' }))
      await user.click(screen.getByRole('button', { name: 'Close' }))
    }

    const tray = container.querySelector('[aria-label="Compare tray"]')
    expect(tray).toHaveTextContent('4 of 4')

    await user.click(within(tray).getByRole('button', { name: 'Clear' }))
    expect(container.querySelector('[aria-label="Compare tray"]')).not.toBeInTheDocument()
  })

  test('is for this visit only: nothing is remembered after a reload', async () => {
    const { user, container, unmount } = renderApp()
    await user.click(screen.getAllByRole('button', { name: /^Details for / })[0])
    await user.click(screen.getByRole('button', { name: 'Compare' }))
    expect(container.querySelector('[aria-label="Compare tray"]')).toBeInTheDocument()
    unmount()
    const again = renderApp()
    expect(again.container.querySelector('[aria-label="Compare tray"]')).toBeNull()
  })
})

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
  })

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

describe('your room: liked colour and keeping question', () => {
  test('asks one question at a time, in a bordered card, with an obvious Skip, then Next and Back', async () => {
    const { user } = renderApp({ hash: '#room', mainId: 'farrow-ball-hague-blue' })
    const card = () => screen.getByText(/^Question \d of 3$/).closest('section')
    expect(within(card()).getByRole('heading', { name: 'Which room is it?' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /main window face/ })).toBeNull()
    expect(screen.queryByRole('heading', { name: /Are you keeping anything/ })).toBeNull()

    expect(screen.getByRole('button', { name: 'Skip this question' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Next/ })).toBeNull()
    await user.click(within(screen.getByRole('group', { name: 'Room type' })).getByRole('button', { name: 'Bedroom' }))
    expect(screen.getByText('Question 2 of 3')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Which room is it?' })).toBeNull()
    expect(screen.getByText(/Room:/).closest('li')).toHaveTextContent('Bedroom')

    await user.click(screen.getByRole('button', { name: 'Not sure' }))
    expect(screen.getByText(/Window faces:/).closest('li')).toHaveTextContent('Not sure')
    expect(screen.getByRole('button', { name: 'See my scheme' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Change room' }))
    expect(screen.getByRole('heading', { name: 'Which room is it?' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Back to colours' }))
    expect(heading('A colour you like')).toBeInTheDocument()
  })

  test('the progress tracker marks the current step and finished steps', async () => {
    const { user } = renderApp({ hash: '#room', mainId: 'farrow-ball-hague-blue' })
    expect(within(progress()).getByRole('button', { name: /Room/ })).toHaveAttribute('aria-current', 'step')
    expect(within(progress()).getByRole('button', { name: /Colour.*\(done\)/ })).toBeInTheDocument()
    await toKeeping(user)
    await user.click(screen.getByRole('button', { name: 'See my scheme' }))
    expect(within(progress()).getByRole('button', { name: /Room.*\(done\)/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Back to your room' }))
    expect(heading('Your room')).toBeInTheDocument()
  })

  test('the colour step shows an obvious Next once a colour is chosen', async () => {
    const { user } = renderApp({ mainId: 'farrow-ball-hague-blue' })
    const bar = screen.getByRole('region', { name: 'Next step' })
    expect(bar).toHaveTextContent('Hague Blue')
    expect(bar).toHaveTextContent('Farrow & Ball')
    await user.click(within(bar).getByRole('button', { name: 'Next: your room' }))
    expect(heading('Your room')).toBeInTheDocument()
  })

  test('without a paint, the room page asks you to choose a colour you like', async () => {
    const { user } = renderApp({ hash: '#room' })
    await user.click(screen.getByRole('button', { name: 'Choose a colour you like' }))
    await user.type(screen.getByLabelText('Filter colours'), 'Hague')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Hague Blue/ }))
    expect(screen.getByRole('button', { name: 'Change colour' })).toBeInTheDocument()
    expect(screen.getByText('Hague Blue', { selector: '.likedRow strong' })).toBeInTheDocument()
  })

  test('the liked colour is the main wall of the scheme', async () => {
    const { user } = renderApp({ hash: '#room', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Change colour' }))
    await user.type(screen.getByLabelText('Filter colours'), 'Red 03')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Red 03/ }))
    await user.click(within(progress()).getByRole('button', { name: /Scheme/ }))
    expect(mainWall()).toHaveTextContent('Red 03')
  })

  test("things you're keeping only show after answering Yes", async () => {
    const { user } = renderApp({ hash: '#room', mainId: 'farrow-ball-hague-blue', keeping: '' })
    await toKeeping(user)
    expect(screen.getByRole('heading', { name: /Are you keeping anything/ })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: "Things you're keeping" })).not.toBeInTheDocument()
    const question = screen.getByRole('group', { name: /Are you keeping anything/ })
    await user.click(within(question).getByRole('button', { name: 'Yes' }))
    expect(within(question).getByRole('button', { name: 'Yes' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('region', { name: "Things you're keeping" })).toBeInTheDocument()
    await user.click(within(question).getByRole('button', { name: 'No' }))
    expect(screen.queryByRole('region', { name: "Things you're keeping" })).not.toBeInTheDocument()
    expect(localStorage.getItem('pc-keeping')).toBe('no')
  })

  test('answering No ignores kept items in the scheme', () => {
    localStorage.setItem('pc-kept', JSON.stringify([{ name: 'Floor', kind: 'floor', hex: '#C9A27A', lab: [69.3, 7.3, 24.5], matchName: 'Beech' }]))
    const { container, unmount } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue', keeping: 'yes' })
    const floorYes = container.querySelector('[data-role="floor"]').style.background
    expect(floorYes).toBe('rgb(201, 162, 122)')
    unmount()
    const { container: c2 } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue', keeping: 'no' })
    expect(c2.querySelector('[data-role="floor"]').style.background).not.toBe(floorYes)
  })
})

describe('scheme compass', () => {
  test('clicking a direction changes the light note and is remembered', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const compass = screen.getByRole('radiogroup', { name: 'Which way the main window faces' })
    expect(within(compass).getAllByRole('radio')).toHaveLength(8)
    await user.click(within(compass).getByRole('radio', { name: 'North-facing' }))
    expect(within(compass).getByRole('radio', { name: 'North-facing' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText('North-facing.')).toBeInTheDocument()
    expect(localStorage.getItem('pc-orientation')).toBe('N')
  })

  test('north and south light pick different supporting colours', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const names = () => [...container.querySelectorAll('[data-role] button > strong')].map(s => s.textContent)
    await user.click(screen.getByRole('radio', { name: 'North-facing' }))
    const north = names()
    await user.click(screen.getByRole('radio', { name: 'South-facing' }))
    const south = names()
    expect(south[0]).toBe(north[0])
    expect(south.slice(1, 4)).not.toEqual(north.slice(1, 4))
  })
})

describe('scheme tiles', () => {
  const roles = (container) => [...container.querySelectorAll('[data-role]')].map(t => t.dataset.role)

  test('each colour has a ? tooltip naming the method that chose it', () => {
    renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const main = screen.getByRole('button', { name: 'About how walls 60% was chosen' })
    expect(main).toHaveTextContent('?')
    expect(main).toHaveAccessibleDescription(/Your colour/)
    for (const r of ['other walls 30%', 'accent 10%', 'woodwork', 'floor', 'fabrics', 'windows']) {
      const tip = screen.getByRole('button', { name: `About how ${r} was chosen` })
      expect(tip.getAttribute('aria-describedby')).toBeTruthy()
      expect(document.getElementById(tip.getAttribute('aria-describedby')).textContent.length).toBeGreaterThan(10)
    }
  })

  test('after a rework the tooltip names the method', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Rework unlocked colours' }))
    expect(screen.getByRole('button', { name: 'About how accent 10% was chosen' })).toHaveAccessibleDescription(/Monochromatic/)
  })

  test('arrow keys move a tile and the order is saved', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    expect(roles(container).slice(0, 2)).toEqual(['main', 'secondary'])
    screen.getByRole('button', { name: 'Move walls 60%' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(roles(container).slice(0, 2)).toEqual(['secondary', 'main'])
    expect(JSON.parse(localStorage.getItem('pc-order')).slice(0, 2)).toEqual(['secondary', 'main'])
    await user.keyboard('{ArrowLeft}')
    expect(roles(container).slice(0, 2)).toEqual(['main', 'secondary'])
  })

  test('the scheme has no table, only tiles', () => {
    const { container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    expect(container.querySelector('table')).toBeNull()
    expect(container.querySelectorAll('[data-role]')).toHaveLength(7)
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

describe('see it in your room (phones only)', () => {
  const asPhone = () => { window.matchMedia = vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })) }
  const photo = () => new File(['x'], 'room.jpg', { type: 'image/jpeg' })

  test('does not show on desktop', () => {
    window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    expect(screen.queryByRole('region', { name: 'See it in your room' })).toBeNull()
  })

  test('on a phone, sends the photo and a prompt with the scheme colours', async () => {
    asPhone()
    URL.createObjectURL = vi.fn(() => 'blob:room'); URL.revokeObjectURL = vi.fn()
    const share = vi.fn(() => Promise.resolve())
    Object.assign(navigator, { share, canShare: () => true })
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue', orientation: 'N' })
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn(() => Promise.resolve()) }, configurable: true })
    const panel = screen.getByRole('region', { name: 'See it in your room' })
    await user.upload(within(panel).getByLabelText('Take or choose a photo'), photo())
    expect(within(panel).getByRole('img', { name: 'Your room photo' })).toHaveAttribute('src', 'blob:room')
    await user.click(within(panel).getByRole('button', { name: 'Send to my AI tool' }))
    const data = share.mock.calls[0][0]
    expect(data.files[0].name).toBe('room.jpg')
    expect(data.text).toMatch(/Main walls \(about 60% of the room\): Hague Blue by Farrow & Ball/)
    expect(data.text).toMatch(/faces north/)
    expect(await within(panel).findByRole('status')).toHaveTextContent(/Sent/)
    expect(panel).not.toHaveTextContent(/Claude|ChatGPT/)
    delete navigator.share; delete navigator.canShare
  })

  test('falls back to copying the prompt when the phone cannot share photos', async () => {
    asPhone()
    URL.createObjectURL = vi.fn(() => 'blob:room'); URL.revokeObjectURL = vi.fn()
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const panel = screen.getByRole('region', { name: 'See it in your room' })
    await user.upload(within(panel).getByLabelText('Take or choose a photo'), photo())
    await user.click(within(panel).getByRole('button', { name: 'Send to my AI tool' }))
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/Hague Blue/))
    expect(await within(panel).findByRole('status')).toHaveTextContent(/prompt is copied/)
  })
})

describe("today's colour and the mood board", () => {
  test("the colour step shows today's colour, which you can take or start a scheme from", async () => {
    const { user } = renderApp()
    await openMore(user)
    const card = screen.getByRole('complementary', { name: "Today's colour" })
    const name = card.querySelector('strong').textContent
    await user.click(within(card).getByRole('button', { name: 'Take card' }))
    expect(within(card).getByRole('button', { name: 'Put back' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(within(card).getByRole('button', { name: 'Start a scheme' }))
    expect(heading('Your room')).toBeInTheDocument()
    expect(screen.getByText(name, { selector: 'strong' })).toBeInTheDocument()
  })

  test('swapping a colour on the scheme page slides the old card off', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    expect(container.querySelector('.leave')).toBeNull()
    await changeTile(user, screen.getByRole('button', { name: /Floor: .*Change, shade or keep/ }))
    await user.click(within(screen.getByRole('region', { name: 'Common wood floors' })).getByRole('button', { name: /^Walnut/ }))
    const floor = container.querySelector('[data-role="floor"]')
    expect(floor).toHaveClass('justDropped')
    expect(floor.querySelector('.leave')).toBeInTheDocument()
  })
})

describe('fan deck', () => {
  const toFan = async (user) => {
    await openMore(user)
    await user.click(screen.getByRole('button', { name: 'Fan deck' }))
  }

  test('the colour step switches between Search and Fan deck, and remembers the choice', async () => {
    const { user, container, unmount } = renderApp()
    await openMore(user)
    expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Fan deck' }))
    expect(screen.queryByLabelText('What colour are you thinking of?')).toBeNull()
    expect(container.querySelectorAll('[data-key]').length).toBeGreaterThan(150)
    expect(screen.getByText('Tap a card to see the paints behind it.')).toBeInTheDocument()
    unmount()
    renderApp()
    expect(screen.getByRole('button', { name: 'Fan deck' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(screen.getByLabelText('What colour are you thinking of?')).toBeInTheDocument()
  })

  test("tapping a card lists the paints behind it with their brands; Zoom finds yours", async () => {
    const { user, container } = renderApp({ mainId: 'farrow-ball-hague-blue' })
    await toFan(user)
    await user.click(screen.getByRole('button', { name: 'Zoom to my colour' }))
    const panel = screen.getByRole('region', { name: 'Paints like this' })
    expect(within(panel).getByRole('heading')).toHaveTextContent(/paints? like this/)
    const hague = within(panel).getByRole('button', { name: 'See Hague Blue, Farrow & Ball' })
    expect(hague).toHaveTextContent('Farrow & Ball')
    within(panel).getAllByRole('button').forEach(b => expect(b.querySelector('small').textContent).not.toBe(''))
    expect(container.querySelector('[data-key][aria-pressed="true"]')).toHaveClass('mine')
    await user.click(hague)
    expect(screen.getByRole('dialog', { name: 'Colour inspector' })).toHaveTextContent('Hague Blue')
  })

  test('arrow keys move between cards', async () => {
    const { user, container } = renderApp({ mainId: 'farrow-ball-hague-blue' })
    await toFan(user)
    const start = container.querySelector('[data-key][tabindex="0"]')
    start.focus()
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).not.toBe(start)
    expect(document.activeElement).toHaveClass('card')
    expect(document.activeElement).toHaveAttribute('aria-pressed', 'true')
  })

  test('brand filters apply to the fan deck, right above it', async () => {
    const { user } = renderApp()
    await toFan(user)
    for (const b of ['Dulux', 'Crown', "Johnstone's", 'Valspar', 'Little Greene', 'Lick']) await user.click(screen.getByRole('checkbox', { name: b }))
    const fb = PAINTS.filter(p => p.brand === 'farrow-ball').length
    expect(screen.getByText(`${fb} colours`)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'All brands' }))
    expect(screen.getByText(`${PAINTS.length} colours`)).toBeInTheDocument()
  })

  test('the neutrals in the middle of the fan are labelled', async () => {
    const { user, container } = renderApp()
    await toFan(user)
    expect(container.querySelector('text')).toHaveTextContent('NEUTRALS')
  })

  test('the swap picker has the same switch; choosing from the fan deck swaps the colour', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await changeTile(user, screen.getByRole('button', { name: /Other walls 30%: .*Change, shade or keep/ }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Fan deck' }))
    expect(within(dialog).queryByLabelText('Filter colours')).toBeNull()
    await user.click(within(dialog).getByRole('button', { name: 'Zoom to my colour' }))
    const choices = within(dialog).getAllByRole('button', { name: /^Choose / }).filter(b => !b.disabled)
    const pick = choices.find(b => !/\(in use\)/.test(b.getAttribute('aria-label')))
    const name = pick.querySelector('strong').textContent
    await user.click(pick)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(container.querySelector('[data-role="secondary"] strong')).toHaveTextContent(name)
  })

  test('the picker keeps its search and families in a pinned header above the colours', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await changeTile(user, screen.getByRole('button', { name: /Other walls 30%: .*Change, shade or keep/ }))
    const top = container.querySelector('.top')
    expect(top).toContainElement(screen.getByLabelText('Filter colours'))
    expect(top).toContainElement(screen.getByLabelText('Picker families'))
    expect(container.querySelector('.body .grid')).toBeInTheDocument()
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
    const { user } = renderApp({ hash: '#settings' })
    const yours = within(screen.getByRole('group', { name: 'Your brands' }))
    expect(yours.getByRole('checkbox', { name: 'Lick' })).toBeDisabled()
    await user.click(yours.getByRole('button', { name: 'Show all brands' }))
    expect(yours.getByRole('checkbox', { name: 'Dulux' })).toBeChecked()
  })
})

describe('printing', () => {
  test('the scheme page adds a one-page print sheet listing every colour', () => {
    renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const sheet = document.body.querySelector(':scope > .sheet')
    expect(sheet).not.toBeNull()
    expect(sheet.querySelectorAll('li').length).toBe(document.querySelectorAll('[data-role]').length)
    expect(sheet).toHaveTextContent('Hague Blue')
  })
})

describe('shades and sorting', () => {
  test('the colour cross moves lighter, warmer, cooler and darker, retraces with Back and Next, then opens the result', async () => {
    const { user } = renderApp()
    const hague = PAINTS.find(p => p.id === 'farrow-ball-hague-blue')
    await user.type(screen.getByLabelText('What colour are you thinking of?'), 'Hague')
    await user.click(screen.getByRole('button', { name: HAGUE }))
    await user.click(screen.getByRole('button', { name: /Tune this colour/ }))
    const tuner = screen.getByRole('dialog', { name: 'Colour tuner' })
    const station = () => within(tuner).getByRole('status').querySelector('strong').textContent
    expect(station()).toBe('Hague Blue')
    await user.click(within(tuner).getByRole('button', { name: /Lighter/ }))
    const lighter = PAINTS.find(p => p.name === station())
    expect(lighter.lab[0]).toBeGreaterThan(hague.lab[0])
    await user.click(within(tuner).getByRole('button', { name: /^Warmer: / }))
    const warmer = station()
    expect(warmer).not.toBe(lighter.name)
    // The opposite move comes straight back, and Back and Next retrace the trail.
    await user.click(within(tuner).getByRole('button', { name: /^Cooler: / }))
    expect(station()).toBe(lighter.name)
    await user.click(within(tuner).getByRole('button', { name: '‹ Back' }))
    expect(station()).toBe(warmer)
    await user.click(within(tuner).getByRole('button', { name: 'Back to Hague Blue' }))
    expect(station()).toBe('Hague Blue')
    await user.click(within(tuner).getByRole('button', { name: 'Next ›' }))
    expect(station()).toBe(lighter.name)
    await user.click(within(tuner).getByRole('button', { name: 'Back to Hague Blue' }))
    await user.click(within(tuner).getByRole('button', { name: /^Darker: / }))
    const darker = station()
    await user.click(within(tuner).getByRole('button', { name: 'See this colour' }))
    const panel = screen.getByRole('dialog', { name: 'Colour inspector' })
    expect(within(panel).getByRole('heading', { level: 2 }).textContent).toBe(darker)
    expect(PAINTS.find(p => p.name === darker).lab[0]).toBeLessThan(hague.lab[0])
  })

  test('by family, each family runs light to dark', async () => {
    const { user, container } = renderApp()
    await user.click(screen.getByRole('button', { name: 'blue'.replace(/^./, c => c.toUpperCase()) }))
    const names = [...container.querySelectorAll('article strong')].map(e => e.textContent)
    const blues = PAINTS.filter(p => p.family === 'blue')
    const L = names.map(n => blues.find(p => p.name === n)?.lab[0]).filter(v => v !== undefined)
    expect(L.length).toBeGreaterThan(3)
    for (let i = 1; i < L.length; i++) expect(L[i]).toBeLessThanOrEqual(L[i - 1])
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
  test('Settings lists every version, and the footer shows the latest', () => {
    renderApp({ hash: '#settings' })
    const history = screen.getByRole('region', { name: 'Version history' })
    const versions = within(history).getAllByRole('heading', { level: 3 }).map(h => h.textContent)
    expect(versions[0]).toMatch(/^Version \d+\.\d\d/)
    expect(screen.getByRole('contentinfo')).toHaveTextContent(`Version ${versions[0].split(' ')[1]}`)
  })
})

describe('tuning windows and woodwork', () => {
  test('windows and woodwork have Tune like any other colour; the floor does not', () => {
    renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    expect(screen.getByRole('button', { name: 'Tune windows colour' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tune woodwork colour' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tune floor colour' })).toBeNull()
  })

  test('tuning the window frames opens the tuner on them', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Tune windows colour' }))
    const tuner = screen.getByRole('dialog', { name: 'Tune windows' })
    expect(within(tuner).getByRole('status')).toHaveTextContent('White window frames')
  })
})

describe('scheme tile menu', () => {
  test('the menu button opens the same choices, with Preview, Tune and Remove', async () => {
    const { user } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    await user.click(screen.getByRole('button', { name: 'Options for accent 10%' }))
    const choices = screen.getByRole('group', { name: 'Choices for accent 10%' })
    await user.click(within(choices).getByRole('button', { name: 'Tune' }))
    expect(screen.getByRole('dialog', { name: 'Tune accent 10%' })).toBeInTheDocument()
  })
})

describe('closing the colour details', () => {
  test('a click on the page behind closes the details panel', async () => {
    const { user } = renderApp()
    await user.click(screen.getAllByRole('button', { name: /^Details for / })[0])
    expect(screen.getByRole('dialog', { name: 'Colour inspector' })).toBeInTheDocument()
    await user.click(heading('A colour you like'))
    expect(screen.queryByRole('dialog', { name: 'Colour inspector' })).toBeNull()
  })
})

describe('the fan comes first', () => {
  test('showing the fan deck scrolls the page to it', async () => {
    const scrolled = []
    Element.prototype.scrollIntoView = function () { scrolled.push(this) }
    const { user } = renderApp()
    await openMore(user)
    await user.click(screen.getByRole('button', { name: 'Fan deck' }))
    expect(scrolled.some(el => el.querySelector('[data-key]'))).toBe(true)
    delete Element.prototype.scrollIntoView
  })
})

describe('find similar', () => {
  test('pressing Find similar scrolls the list into view', async () => {
    const scrolled = []
    Element.prototype.scrollIntoView = function () { scrolled.push(this) }
    const { user } = renderApp()
    await user.click(screen.getAllByRole('button', { name: /^Details for / })[0])
    await user.click(screen.getByRole('button', { name: 'Find similar' }))
    expect(scrolled.some(el => el.textContent.startsWith('Find similar'))).toBe(true)
    delete Element.prototype.scrollIntoView
  })
})
