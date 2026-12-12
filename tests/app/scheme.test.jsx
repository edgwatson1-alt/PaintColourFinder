// The scheme page: tiles, swaps, rework, the compass, sharing and printing.
import { describe, test, expect, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import { PAINTS } from '../../src/data/paints.js'
import { renderApp, progress, goStep, toKeeping, openMore, changeTile } from './helpers.jsx'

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

describe('rework around what you are keeping', () => {
  const paintNames = (container) => [...container.querySelectorAll('[data-role] button > strong')].map(s => s.textContent)

  test('each rework tries the next mix of colours, and undo restores the scheme', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const before = paintNames(container)
    const reworkNote = () => screen.getAllByRole('note').find(n => /Based on Hague Blue/.test(n.textContent))
    const seen = []
    for (let i = 0; i < 3; i++) {
      await user.click(screen.getByRole('button', { name: i ? 'Try another mix' : 'Rework unlocked colours' }))
      seen.push(reworkNote().querySelector('strong').textContent)
      expect(paintNames(container)[0]).toBe('Hague Blue')
    }
    expect(seen).toEqual(['Shades of your colour.', 'Neighbouring colours.', 'Opposite colours.'])
    const note = reworkNote()
    expect(note).toHaveTextContent(/Other walls 30%:/)
    expect(note).toHaveTextContent(/Kept as they are|Nothing is locked/)
    await user.click(screen.getByRole('button', { name: 'Undo rework' }))
    expect(paintNames(container)).toEqual(before)
  })

  test('locked colours survive a rework; unlocked ones can change', async () => {
    const { user, container } = renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const before = paintNames(container)
    await user.click(screen.getByRole('button', { name: 'Lock other walls 30%' }))
    expect(screen.getByRole('button', { name: 'Unlock other walls 30%' })).toHaveAttribute('aria-pressed', 'true')
    for (let i = 0; i < 3; i++) await user.click(screen.getByRole('button', { name: /Rework unlocked colours|Try another mix/ }))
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
    expect(screen.getAllByRole('note').find(n => /Based on/.test(n.textContent))).toHaveTextContent('Sofa (Terracotta Dream (Dulux))')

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

describe('printing', () => {
  test('the scheme page adds a one-page print sheet listing every colour', () => {
    renderApp({ hash: '#scheme', mainId: 'farrow-ball-hague-blue' })
    const sheet = document.body.querySelector(':scope > .sheet')
    expect(sheet).not.toBeNull()
    expect(sheet.querySelectorAll('li').length).toBe(document.querySelectorAll('[data-role]').length)
    expect(sheet).toHaveTextContent('Hague Blue')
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
