// Exploring more colours round the colour wheel.
import { describe, test, expect } from 'vitest'
import { screen, within } from '@testing-library/react'
import { renderApp, heading } from './helpers.jsx'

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

describe('explore tooltips', () => {
  test('each relationship title has an info tooltip explaining it', () => {
    renderApp({ hash: '#explore', mainId: 'farrow-ball-hague-blue' })
    for (const name of ['Shades of your colour', 'Neighbouring colours', 'Opposite colours', 'Softer opposites', 'Three-way mix', 'Bold mix']) {
      const button = screen.getByRole('button', { name: `About ${name}` })
      const tip = document.getElementById(button.getAttribute('aria-describedby'))
      expect(tip).toHaveAttribute('role', 'tooltip')
      expect(tip.textContent.length).toBeGreaterThan(40)
      expect(button).toHaveAccessibleDescription(tip.textContent)
    }
  })

  test('tapping toggles the tooltip open', async () => {
    const { user } = renderApp({ hash: '#explore', mainId: 'farrow-ball-hague-blue' })
    const button = screen.getByRole('button', { name: 'About Opposite colours' })
    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })
})
