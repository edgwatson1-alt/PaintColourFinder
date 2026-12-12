// Getting started: the primer, finding a colour, examples, the fan deck and today's colour.
import { describe, test, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import App from '../../src/app/App.jsx'
import { BRANDS, PAINTS } from '../../src/data/paints.js'
import { HAGUE, renderApp, toQuestion, openMore, heading, schemeBar, mainWall, changeTile } from './helpers.jsx'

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
    expect(screen.getByRole('heading', { name: 'Shades of your colour' })).toBeInTheDocument()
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
    for (const b of BRANDS.filter(b => b.id !== 'farrow-ball')) await user.click(screen.getByRole('checkbox', { name: b.name }))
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
