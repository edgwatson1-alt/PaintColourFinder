import { KEYS } from '../../data/storage.js'
import { WOOD_COLOURS } from '../../data/woods.js'
import { LIGHT } from '../../domain/colour/scheme.js'
import { COMPASS_POINTS, orientationName } from '../../domain/room.js'
import { moveKeyTo, neighbourKey, SCHEME_ROLES, usedPaintIds, visibleRoles } from '../../domain/scheme/roles.js'
import * as Session from '../../domain/scheme/session.js'
import { schemeSummary } from '../../domain/scheme/summary.js'
import { roomPreviewPrompt } from '../../share/roomPreview.js'
import { shareSchemeToWhatsApp } from '../../share/schemeImage.js'
import { usePersistentState } from '../../state/usePersistentState.js'
import { Compass } from '../../ui/Compass.jsx'
import { ToggleButton } from '../../ui/ToggleButton.jsx'
import { useDragOver } from '../../ui/useDragOver.js'
import { Tip } from '../../ui/Tip.jsx'
import { PrintSheet } from './PrintSheet.jsx'
import { ReworkPanel } from './ReworkPanel.jsx'
import { RoomPreview } from './RoomPreview.jsx'
import { schemeSaver } from './saveScheme.js'
import { SchemeStrip } from './SchemeStrip.jsx'
import { SchemeTile } from './SchemeTile.jsx'
import { useChangedColours } from './useChangedColours.js'
import styles from './SchemePage.module.css'

function ExampleControls({ sameBrand, setSameBrand, onAnother }) {
  return (
    <div className={styles.example}>
      <button className="pill" onClick={onAnother}>Get another example</button>
      <div className={styles.brandMode} role="group" aria-label="Example brands">
        <ToggleButton on={sameBrand} onClick={() => setSameBrand(true)}>Same brand</ToggleButton>
        <ToggleButton on={!sameBrand} onClick={() => setSameBrand(false)}>Mix brands</ToggleButton>
      </div>
    </div>
  )
}

// The compass and what the room's light does to colour.
function LightPanel({ orientation, roomType, onOrientation }) {
  return (
    <div className={styles.light}>
      <Compass value={orientation} onChange={onOrientation} />
      <div className={styles.lightText}>
        <h2>Light in the room</h2>
        {orientation
          ? <p role="note" className={styles.note}><strong>{orientationName(orientation)}-facing.</strong> {LIGHT[orientation].note}</p>
          : <p className={styles.note}>Click the compass to say which way the main window faces. Unlocked colours adjust to suit the light.</p>}
        {roomType && <p className={styles.roomType}><strong>Room:</strong> {roomType}</p>}
      </div>
    </div>
  )
}

function SchemeTip({ tips }) {
  const tip = tips.first(['swap', 'lock', 'rework'])
  if (tip === 'swap') return <Tip className={styles.firstTip} onDone={() => tips.done('swap')}>tap a colour to change it, make it a shade lighter or darker, or keep it.</Tip>
  if (tip === 'lock') return <Tip className={styles.firstTip} onDone={() => tips.done('lock')}>tap the <strong>padlock</strong> on a colour to lock it, so it stays put. Tap it again to unlock. A locked padlock is filled in.</Tip>
  if (tip === 'rework') return <Tip className={styles.firstTip} onDone={() => tips.done('rework')}><strong>Rework unlocked colours</strong> finds new suggestions for every unlocked colour. Locked colours stay as they are.</Tip>
  return null
}

function RemovedRoles({ removed, onRestore }) {
  if (!removed.length) return null
  return <p className={styles.removed}>Removed: {SCHEME_ROLES.filter(r => removed.includes(r.key)).map(r => <button key={r.key} className="pill" onClick={() => onRestore(r.key)}>Add {r.bar.toLowerCase()} back</button>)}</p>
}

// The end of the scheme: one sentence that sums it up, big Save and Share buttons,
// then the smaller ways on (explore more colours, print).
function SchemeActions({ title, scheme, roles, session, saver, onExplore }) {
  const share = () => shareSchemeToWhatsApp({
    title,
    subtitle: `Built around ${scheme.main.name} (${scheme.main.brandName})`,
    rows: roles.map(r => ({ role: r.bar, name: scheme[r.key].name, detail: [scheme[r.key].brandName, scheme[r.key].code].filter(Boolean).join(' '), hex: scheme[r.key].hex })),
  })
  return (
    <div className={styles.actions}>
      <p className={styles.summary}>{schemeSummary(scheme, session)}</p>
      <div className={styles.bigActions}>
        {saver.active
          ? <button className="primary" onClick={saver.updateActive}>Update saved scheme</button>
          : <button className="primary" onClick={saver.saveNew}>Save scheme</button>}
        <button className="pill" onClick={share}>Share on WhatsApp</button>
      </div>
      <div className={styles.moreActions}>
        <button className="pill" onClick={onExplore}>Explore more colours</button>
        {saver.active && <button className="text-link" onClick={saver.saveNew}>Save as new</button>}
        <button className="text-link" onClick={() => window.print()}>Print / Save as PDF</button>
      </div>
    </div>
  )
}

// The cards of a built scheme, with everything that works on them.
// setOrder saves the user's order of the cards (role keys).
function SchemeBoard({ scheme, session, update, roles, setOrder, savedSchemes, setSavedSchemes, tips, expert, isMobile, actions }) {
  // Moves work on the order on show, so they feel natural.
  const keys = roles.map(r => r.key)
  const moveTo = (key, targetKey) => setOrder(moveKeyTo(keys, key, targetKey))
  const moveBy = (key, delta) => { const target = neighbourKey(keys, key, delta); if (target) moveTo(key, target) }
  const drag = useDragOver('data-role', moveTo)
  const changed = useChangedColours(Object.fromEntries(roles.map(r => [r.key, scheme[r.key].hex])))
  const saver = schemeSaver({ session, update, scheme, roles, saved: savedSchemes, setSaved: setSavedSchemes, notify: actions.notify, onView: actions.viewSchemes })
  const title = session.example ? 'Example paint scheme' : 'My paint scheme'

  // Swapping or tuning a card pins its new colour, so a rework leaves it alone.
  const pin = (role, paint) => role.key === 'main' ? update(Session.swapMain, paint.id) : update(Session.pinRole, role.key, paint)
  const swap = (role) => actions.openPicker({
    title: `Swap ${role.bar.toLowerCase()} colour`,
    excludeIds: usedPaintIds(scheme, roles, role.key),
    currentId: scheme[role.key]?.id,
    extra: role.key === 'floor' ? { title: 'Common wood floors', items: WOOD_COLOURS } : null,
    onPick: (paint) => pin(role, paint),
  })
  // Tuning never lands on a colour already used elsewhere in the scheme.
  const tune = (role) => actions.openTuner(scheme[role.key], {
    title: `Tune ${role.bar.toLowerCase()}`,
    pickLabel: `Use for ${role.bar.toLowerCase()}`,
    excludeIds: usedPaintIds(scheme, roles, role.key),
    onPick: (paint) => pin(role, paint),
  })
  // One shade along a fixed strip, skipping paints used elsewhere; pins the result.
  const shade = (role, dir) => {
    const current = scheme[role.key]
    const next = actions.shadeOf(current, dir, usedPaintIds(scheme, roles, role.key))
    if (next) pin(role, next)
    else actions.notify(`No ${dir > 0 ? 'lighter' : 'darker'} shade of ${current.name} in your brands`)
  }
  const handlers = (role) => ({
    swap: () => swap(role),
    tune: () => tune(role),
    shade: (dir) => shade(role, dir),
    preview: () => actions.openInspector(scheme[role.key]),
    startDrag: () => drag.startDrag(role.key),
    moveBy: (delta) => moveBy(role.key, delta),
    toggleLock: () => update(Session.toggleLock, role.key, scheme),
    remove: () => update(Session.removeRole, role.key),
  })

  return <>
    <LightPanel orientation={session.orientation} roomType={session.roomType} onOrientation={v => update(Session.answerRoom, { orientation: v })} />
    <SchemeTip tips={tips} />
    <ReworkPanel className={styles.rework} scheme={scheme} roles={roles} orientation={session.orientation} onRework={() => update(Session.rework)} onUndo={() => update(Session.undoRework)} />
    <SchemeStrip className={styles.strip} scheme={scheme} roles={roles} onPreview={actions.openInspector} />
    <div className={styles.bar} aria-label="60-30-10 scheme">
      {roles.map(r => <SchemeTile key={r.key} role={r} paint={scheme[r.key]} why={scheme.why[r.key] || {}} dragging={drag.dragging === r.key}
        oldHex={changed[r.key]} expert={expert} on={handlers(r)} />)}
    </div>
    <RemovedRoles removed={session.removedRoles} onRestore={key => update(Session.restoreRole, key)} />
    <p className="tip">This is a 60-30-10 proportion guide. It is a convention, not an empirical rule.</p>
    {isMobile && <RoomPreview mainName={scheme.main.name} promptFor={(drench) => roomPreviewPrompt({
      roles: roles.map(r => ({ key: r.key, paint: scheme[r.key], kept: scheme.why[r.key]?.method === 'Keeping list' })),
      roomType: session.roomType, orientation: session.orientation, drench,
    })} />}
    <SchemeActions title={title} scheme={scheme} roles={roles} session={session} saver={saver} onExplore={actions.explore} />
    <PrintSheet title={title} scheme={scheme} roles={roles} roomType={session.roomType} orientation={session.orientation} />
  </>
}

// Step 3: the scheme built around the colour you like.
// brands: the brand choice (see state/useBrandChoice.js); suggestions and tuning use its browsed paints.
// actions: openPicker, openInspector, openTuner, shadeOf(paint, dir, skip), notify, navigate, explore (step 4), viewSchemes (in the swatch book).
export function SchemePage({ scheme, session, update, brands, savedSchemes, setSavedSchemes, tips, expert, isMobile, actions }) {
  const { example } = session
  const [order, setOrder] = usePersistentState(KEYS.tileOrder, [])
  const roles = scheme ? visibleRoles(scheme, { removedRoles: session.removedRoles, roomType: session.roomType, tileOrder: order }) : []
  // Another example: a random colour from the brands on show, and a random window direction.
  const anotherExample = () => {
    const others = (list) => list.filter(p => p.id !== session.mainId)
    const pool = others(brands.browsedPaints).length ? others(brands.browsedPaints) : others(brands.shopPaints)
    const pick = pool[Math.floor(Math.random() * pool.length)]
    update(Session.anotherExample, pick, COMPASS_POINTS[Math.floor(Math.random() * COMPASS_POINTS.length)])
  }
  return (
    <section className={styles.page}>
      {!example && <button className="back-button" onClick={() => actions.navigate('room')}><span aria-hidden="true">← </span>Back to your room</button>}
      <p className="eyebrow">Step 3</p><h1>{example ? 'Example room scheme' : 'Your scheme'}</h1>
      {example && <ExampleControls sameBrand={session.exampleSameBrand} setSameBrand={v => update(Session.answerRoom, { exampleSameBrand: v })} onAnother={anotherExample} />}
      {!scheme && <p>Choose a paint first. <button className="pill" onClick={() => actions.navigate('colour')}>Choose a colour</button></p>}
      {scheme && <SchemeBoard scheme={scheme} session={session} update={update} roles={roles} setOrder={setOrder}
        savedSchemes={savedSchemes} setSavedSchemes={setSavedSchemes} tips={tips} expert={expert} isMobile={isMobile} actions={actions} />}
    </section>
  )
}
