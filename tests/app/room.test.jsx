// Your room: the room questions, things you are keeping, kitchens and floors.
import { describe, test, expect } from 'vitest'
import { screen, within } from '@testing-library/react'
import { PAINTS } from '../../src/data/paints.js'
import { renderApp, progress, toKeeping, heading, mainWall, changeTile } from './helpers.jsx'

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
