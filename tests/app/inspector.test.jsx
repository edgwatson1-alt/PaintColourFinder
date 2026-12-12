// The colour details panel and Find similar.
import { describe, test, expect } from 'vitest'
import { screen, within } from '@testing-library/react'
import { HAGUE, renderApp, heading } from './helpers.jsx'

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

describe('no compare feature', () => {
  test('the colour details offer no Compare button', async () => {
    const { user } = renderApp()
    await user.click(screen.getAllByRole('button', { name: /^Details for / })[0])
    expect(screen.queryByRole('button', { name: /compare/i })).not.toBeInTheDocument()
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
