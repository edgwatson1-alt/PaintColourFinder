import { describe, expect, test } from 'vitest'
import { CATALOGUE, PAINTS_BY_ID, lightLevel } from '../../src/domain/paints/catalogue.js'
import { matchesQuery, searchPaints, filterPicker, FAMILY_ORDER } from '../../src/domain/paints/search.js'
import { browsedBrandIds, chosenBrandIds, filterWithNewBrands, shopBrandIds, toggleId, withNewBrands } from '../../src/domain/paints/brands.js'
import { canRemove, moveKeyTo, neighbourKey, SCHEME_ROLES, usedPaintIds, visibleRoles } from '../../src/domain/scheme/roles.js'
import * as Session from '../../src/domain/scheme/session.js'
import { describeRework, reworkHow, wheelStep } from '../../src/domain/scheme/rework.js'
import { roomAnswers, roomAnswerNotes } from '../../src/domain/room.js'
import { buildScheme } from '../../src/domain/colour/scheme.js'
import { RELATIONSHIPS } from '../../src/domain/colour/engine.js'
import * as Saved from '../../src/domain/scheme/savedSchemes.js'

const hague = PAINTS_BY_ID.get('farrow-ball-hague-blue')
const farrow = CATALOGUE.filter(p => p.brand === 'farrow-ball')

describe('paint search', () => {
  test('matches name, code without punctuation, family and undertone', () => {
    expect(matchesQuery(hague, 'hague')).toBe(true)
    expect(matchesQuery(hague, 'no30')).toBe(true)
    expect(matchesQuery(hague, hague.family)).toBe(true)
    expect(matchesQuery(hague, 'zzzz')).toBe(false)
    expect(matchesQuery(hague, '  ')).toBe(true)
  })

  test('by family sorts families in order, each light to dark', () => {
    const list = searchPaints(farrow, { sort: 'family' })
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1], b = list[i]
      const fa = FAMILY_ORDER.indexOf(a.family), fb = FAMILY_ORDER.indexOf(b.family)
      expect(fa < fb || (fa === fb && a.lab[0] >= b.lab[0])).toBe(true)
    }
  })

  test('family filter and dark-to-light sort', () => {
    const blues = searchPaints(farrow, { family: 'blue', sort: 'dark' })
    expect(blues.every(p => p.family === 'blue')).toBe(true)
    expect(blues[0].lab[0]).toBeLessThanOrEqual(blues.at(-1).lab[0])
  })

  test('does not reorder the list it was given', () => {
    const before = farrow.map(p => p.id)
    searchPaints(farrow, { sort: 'light' })
    expect(farrow.map(p => p.id)).toEqual(before)
  })

  test('the picker filter matches brand names too', () => {
    expect(filterPicker(CATALOGUE, { query: 'farrow' }).every(p => p.brand === 'farrow-ball')).toBe(true)
  })

  test('light level in words', () => {
    expect(lightLevel({ lab: [80] })).toBe('Light, L* 80')
    expect(lightLevel({ lab: [45.4] })).toBe('Mid, L* 45')
    expect(lightLevel({ lab: [20] })).toBe('Dark, L* 20')
  })
})

describe('brands', () => {
  const all = ['a', 'b', 'c']
  test('your brands keep catalogue order and are never empty', () => {
    expect(shopBrandIds(all, ['c', 'a'])).toEqual(['a', 'c'])
    expect(shopBrandIds(all, [])).toEqual(all)
  })
  test('filters choose within your brands; none chosen shows them all', () => {
    expect(chosenBrandIds(['a', 'z'], ['a', 'b'])).toEqual(['a'])
    expect(browsedBrandIds([], ['a', 'b'])).toEqual(['a', 'b'])
    expect(browsedBrandIds(['b'], ['a', 'b'])).toEqual(['b'])
  })
  test('toggle', () => {
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b'])
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b'])
  })
  test('brands added since the last visit are switched on', () => {
    expect(withNewBrands(['b'], ['a', 'b'], all)).toEqual(['b', 'c'])
    expect(withNewBrands(['b'], all, all)).toEqual(['b'])
    // A brand filter narrowed to some brands stays as it is.
    expect(filterWithNewBrands(['b'], ['a', 'b'], all)).toEqual(['b'])
    expect(filterWithNewBrands(['a', 'b'], ['a', 'b'], all)).toEqual(all)
  })
})

describe('scheme roles', () => {
  const built = buildScheme({ main: hague, pool: farrow })
  const scheme = { ...built.roles, why: built.why }

  test('kitchen-only cabinets and removed roles are hidden', () => {
    const keys = (opts) => visibleRoles(scheme, { removedRoles: [], roomType: '', tileOrder: [], ...opts }).map(r => r.key)
    expect(keys({})).not.toContain('cabinets')
    expect(keys({ removedRoles: ['accent'] })).not.toContain('accent')
    expect(keys({})[0]).toBe('main')
  })

  test("the user's order comes first, the rest keep their usual order", () => {
    const keys = visibleRoles(scheme, { removedRoles: [], roomType: '', tileOrder: ['trim', 'main'] }).map(r => r.key)
    expect(keys.slice(0, 3)).toEqual(['trim', 'main', 'secondary'])
  })

  test('moving a key down lands after the target, up lands before it', () => {
    expect(moveKeyTo(['a', 'b', 'c', 'd'], 'a', 'c')).toEqual(['b', 'c', 'a', 'd'])
    expect(moveKeyTo(['a', 'b', 'c', 'd'], 'd', 'b')).toEqual(['a', 'd', 'b', 'c'])
    expect(moveKeyTo(['a', 'b'], 'a', 'z')).toEqual(['a', 'b'])
  })

  test('neighbours stop at either end', () => {
    expect(neighbourKey(['a', 'b'], 'a', 1)).toBe('b')
    expect(neighbourKey(['a', 'b'], 'a', -1)).toBe(null)
  })

  test('used paint ids leave out the role being swapped', () => {
    const roles = SCHEME_ROLES.filter(r => ['main', 'secondary'].includes(r.key))
    expect(usedPaintIds(scheme, roles, 'secondary')).toEqual([hague.id])
  })

  test('the main walls can never be removed; others once unlocked; optional ones always', () => {
    const role = (key) => SCHEME_ROLES.find(r => r.key === key)
    expect(canRemove(role('main'), { locked: false })).toBe(false)
    expect(canRemove(role('accent'), { locked: true })).toBe(false)
    expect(canRemove(role('accent'), { locked: false })).toBe(true)
    expect(canRemove(role('floor'), { locked: true })).toBe(true)
  })
})

describe('scheme session', () => {
  const start = { ...Session.emptySession(), mainId: hague.id }
  const paint = farrow.find(p => p.id !== hague.id)

  test('a newly chosen colour starts a new scheme', () => {
    const s = Session.chooseMain({ ...start, example: true, activeSchemeId: 'x' }, paint.id)
    expect(s).toMatchObject({ mainId: paint.id, example: false, activeSchemeId: '' })
  })

  test('examples start on the Tetradic method, and another example goes back to it', () => {
    const method = (s) => RELATIONSHIPS[(Session.activeReworkStep(s) - 1) % RELATIONSHIPS.length].name
    const first = Session.startExample(start)
    expect(method(first)).toBe('Tetradic')
    const reworked = Session.rework(first)
    expect(method(reworked)).toBe('Monochromatic')
    expect(method(Session.anotherExample(reworked, paint, 'S'))).toBe('Tetradic')
  })

  test('swaps only apply to the main colour they were made on', () => {
    const s = Session.pinRole(start, 'accent', paint)
    expect(Session.pinnedColours(s)).toEqual({ accent: paint })
    expect(Session.pinnedColours({ ...s, mainId: 'other' })).toEqual({})
  })

  test('swapping the main walls keeps locked colours', () => {
    const s = Session.swapMain(Session.pinRole(start, 'accent', paint), 'new-main')
    expect(s.mainId).toBe('new-main')
    expect(Session.pinnedColours(s)).toEqual({ accent: paint })
  })

  test('locking pins the colour showing; colours that start locked are unlocked instead', () => {
    const scheme = { accent: paint, main: hague, why: { main: { startsLocked: true }, accent: {} } }
    const locked = Session.toggleLock(start, 'accent', scheme)
    expect(Session.pinnedColours(locked)).toEqual({ accent: paint })
    expect(Session.pinnedColours(Session.toggleLock(locked, 'accent', scheme))).toEqual({})
    expect(Session.unlockedRoles(Session.toggleLock(start, 'main', scheme))).toEqual({ main: true })
  })

  test('each rework moves to the next method, for this main colour only', () => {
    const twice = Session.rework(Session.rework(start))
    expect(Session.activeReworkStep(twice)).toBe(2)
    expect(Session.activeReworkStep({ ...twice, mainId: 'other' })).toBe(0)
    expect(Session.activeReworkStep(Session.undoRework(twice))).toBe(0)
  })

  test('removing and restoring a role', () => {
    const s = Session.removeRole(Session.removeRole(start, 'trim'), 'trim')
    expect(s.removedRoles).toEqual(['trim'])
    expect(Session.restoreRole(s, 'trim').removedRoles).toEqual([])
  })

  test('laying out cards pins them into the next roles and brings removed roles back', () => {
    const [a, b, c] = farrow
    const s = Session.layOut({ ...start, removedRoles: ['secondary', 'floor'] }, [a, b, c], ['main', 'secondary', 'accent', 'trim'])
    expect(s.mainId).toBe(a.id)
    expect(Session.pinnedColours(s)).toEqual({ secondary: b, accent: c })
    expect(s.removedRoles).toEqual(['floor'])
  })

  test('keeping items is only used when the answer is yes', () => {
    const s = Session.addKept(start, { name: 'Sofa' })
    expect(Session.activeKept(s)).toEqual([])
    expect(Session.activeKept(Session.answerRoom(s, { hasKeeping: 'yes' }))).toEqual([{ name: 'Sofa' }])
    expect(Session.removeKept(s, 0).kept).toEqual([])
  })

  test('a snapshot reopens as the same session', () => {
    const s = Session.rework(Session.answerRoom(Session.pinRole(start, 'accent', paint), { roomType: 'Kitchen', orientation: 'S' }))
    const built = buildScheme({ main: hague, pool: farrow })
    const scheme = { ...built.roles, why: built.why }
    const saved = { id: 'saved-1', name: 'Kitchen', ...Session.snapshot(s, scheme, SCHEME_ROLES.slice(0, 2)) }
    const reopened = Session.openSaved(Session.emptySession(), saved)
    expect(reopened).toMatchObject({ mainId: hague.id, roomType: 'Kitchen', orientation: 'S', activeSchemeId: 'saved-1' })
    expect(Session.pinnedColours(reopened)).toEqual({ accent: paint })
    expect(Session.activeReworkStep(reopened)).toBe(1)
    expect(saved.sections.map(x => x.role)).toEqual(['Walls 60%', 'Other walls 30%'])
  })

  test('older saves with only a reworked flag reopen on the first method', () => {
    const reopened = Session.openSaved(Session.emptySession(), { id: 'x', mainId: hague.id, reworked: true, kept: [{}] })
    expect(Session.activeReworkStep(reopened)).toBe(1)
    expect(reopened.hasKeeping).toBe('yes')
  })
})

describe('rework explanations', () => {
  test('wheel steps in words', () => {
    expect(wheelStep({ dh: 30 }, 'X')).toBe('30° clockwise round the colour wheel from X')
    expect(wheelStep({ dh: -30, dL: 12 }, 'X')).toBe('30° anticlockwise round the colour wheel from X, lighter')
    expect(wheelStep({ dh: 180 }, 'X')).toBe('the opposite hue to X')
    expect(wheelStep({ dh: 0, dL: -12 }, 'X')).toBe('the same hue as X, darker')
  })

  test('how each role was chosen', () => {
    const analogous = RELATIONSHIPS.find(r => r.name === 'Analogous')
    expect(reworkHow('secondary', analogous, 'X')).toBe('Closest paint to 30° anticlockwise round the colour wheel from X.')
    expect(reworkHow('main', analogous, 'X')).toBe('')
  })

  test('describes a reworked scheme: method, changed and locked roles, and the light', () => {
    const built = buildScheme({ main: hague, pool: farrow, reworkStep: 2, orientation: 'N' })
    const scheme = { ...built.roles, why: built.why, method: built.method, anchors: built.anchors }
    const roles = SCHEME_ROLES.filter(r => ['main', 'secondary', 'accent', 'floor'].includes(r.key))
    const about = describeRework(scheme, roles, 'N')
    expect(about.method.name).toBe('Analogous')
    expect(about.methodNumber).toBe(2)
    expect(about.nextMethodNumber).toBe(3)
    expect(about.changes.map(c => c.key)).toEqual(['secondary', 'accent'])
    expect(about.locked).toEqual(['Walls 60%'])
    expect(about.light.label).toBe('North-facing room:')
  })
})

describe('room answers', () => {
  test('summaries and notes', () => {
    expect(roomAnswers({ roomType: '', orientation: '', lightUnsure: true, hasKeeping: 'yes', kept: [{}] }))
      .toEqual({ type: 'Not chosen', light: 'Not sure', keeping: '1 item' })
    expect(roomAnswers({ roomType: 'Kitchen', orientation: 'SW', lightUnsure: false, hasKeeping: 'no', kept: [] }))
      .toEqual({ type: 'Kitchen', light: 'South-west', keeping: 'Nothing' })
    expect(roomAnswerNotes({ roomType: 'Kitchen', orientation: '' }).type).toMatch(/cabinets/)
  })
})

describe('saved schemes list', () => {
  const list = [{ id: 'a', name: 'Kitchen' }, { id: 'b', name: 'Hall' }, { id: 'c', name: 'Bedroom' }]
  const ids = (l) => l.map(s => s.id)

  test('names never clash', () => {
    expect(Saved.uniqueSchemeName('Hall', list)).toBe('Hall 2')
    expect(Saved.uniqueSchemeName('Study', list)).toBe('Study')
  })
  test('moving, and moving onto another scheme', () => {
    expect(ids(Saved.moveItem(list, 0, 2))).toEqual(['b', 'c', 'a'])
    expect(Saved.moveItem(list, 0, -1)).toBe(list)
    expect(ids(Saved.moveSchemeOnto(list, 'c', 'a'))).toEqual(['c', 'a', 'b'])
  })
  test('renaming ignores blank names', () => {
    expect(Saved.renameScheme(list, 'a', '  Den ')[0].name).toBe('Den')
    expect(Saved.renameScheme(list, 'a', '   ')).toBe(list)
  })
  test('a copy goes just after the original with an unused name', () => {
    const copy = Saved.copyOf(list[0], list, new Date('2026-12-11T10:00:00Z'))
    expect(copy).toMatchObject({ name: 'Kitchen copy', savedAt: '2026-12-11T10:00:00.000Z' })
    expect(copy.id).not.toBe('a')
    expect(ids(Saved.insertAfter(list, 'a', copy))).toEqual(['a', copy.id, 'b', 'c'])
  })
  test('a deleted scheme goes back where it was, once', () => {
    const without = list.filter(s => s.id !== 'b')
    expect(ids(Saved.restoreScheme(without, list[1], 1))).toEqual(['a', 'b', 'c'])
    expect(Saved.restoreScheme(list, list[1], 1)).toBe(list)
  })
})

describe('isAnswered', () => {
  test('a room question counts as answered once it has an answer', async () => {
    const { isAnswered } = await import('../../src/domain/room.js')
    expect(isAnswered('type', {})).toBe(false)
    expect(isAnswered('type', { roomType: 'Kitchen' })).toBe(true)
    expect(isAnswered('light', { lightUnsure: true })).toBe(true)
    expect(isAnswered('keeping', { hasKeeping: 'no' })).toBe(true)
  })
})
