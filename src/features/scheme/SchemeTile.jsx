import { useEffect, useRef, useState } from 'react'
import { canRemove } from '../../domain/scheme/roles.js'
import { BinIcon, DragIcon, LockIcon, MenuIcon, TuneIcon } from '../../ui/icons.jsx'
import { InfoTip } from '../../ui/InfoTip.jsx'
import { cx } from '../../ui/cx.js'
import styles from './SchemeTile.module.css'

const ARROW_STEPS = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }

function WhyChosen({ role, why }) {
  return (
    <InfoTip className={styles.why} id={`why-${role.key}`} label={`how ${role.bar.toLowerCase()} was chosen`} symbol="?">
      {why.method ? <><strong>{why.method}.</strong> {why.reason}</> : 'Chosen to suit your main colour.'}
    </InfoTip>
  )
}

function LockButton({ role, locked, onToggle }) {
  return (
    <button className={styles.lock} onClick={onToggle} aria-pressed={locked}
      aria-label={`${locked ? 'Unlock' : 'Lock'} ${role.bar.toLowerCase()}`}
      title={locked ? 'Locked: reworks leave this colour alone. Tap to unlock.' : 'Unlocked: reworks may change this colour. Tap to lock.'}><LockIcon locked={locked} /></button>
  )
}

// What tapping a tile (or its menu button) offers: change the colour, a shade lighter or darker, or keep it.
// On computers Preview, Tune and Remove live here too, instead of on the colour (see .more in the CSS).
// Each choice closes the list; so does Escape (handled by the tile).
function TileChoices({ name, locked, canShade, canPreview, canRemove, on, onClose }) {
  const choose = (action) => () => { onClose(); action() }
  return (
    <div className={styles.choices} role="group" aria-label={`Choices for ${name}`}>
      <button type="button" onClick={choose(on.swap)}>Change colour</button>
      {canShade && <button type="button" onClick={choose(() => on.shade(1))} aria-label={`Shade lighter for ${name}`}>Lighter</button>}
      {canShade && <button type="button" onClick={choose(() => on.shade(-1))} aria-label={`Shade darker for ${name}`}>Darker</button>}
      <button type="button" onClick={choose(on.toggleLock)}>{locked ? 'Let it change' : 'Keep this one'}</button>
      {canPreview && <button type="button" className={styles.more} onClick={choose(on.preview)}>Preview</button>}
      {canShade && <button type="button" className={styles.more} onClick={choose(on.tune)}>Tune</button>}
      {canRemove && <button type="button" className={styles.more} onClick={choose(on.remove)}>Remove</button>}
    </div>
  )
}

// One card of the scheme: tap it to change its colour, step a shade lighter or darker, or keep it;
// Preview and Tune sit at the right; drag to reorder; the padlock shows (and toggles) whether reworks
// leave it alone; remove it once unlocked.
// on: { swap, tune, shade(dir), preview, startDrag, moveBy(delta), toggleLock, remove }
export function SchemeTile({ role, paint, why, dragging, oldHex, on }) {
  const [choosing, setChoosing] = useState(false)
  const ref = useRef(null)
  // A tap anywhere outside the tile closes its choices.
  useEffect(() => {
    if (!choosing) return
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setChoosing(false) }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [choosing])
  const name = role.bar.toLowerCase()
  const locked = !!why.locked
  // Any colour can be tuned or shaded, painted or not (e.g. window frames); only the floor is left as it is.
  const tunable = !!paint.lab && role.key !== 'floor'
  const closeOnEscape = (e) => { if (choosing && e.key === 'Escape') { e.stopPropagation(); setChoosing(false) } }
  return (
    <div ref={ref} onKeyDown={closeOnEscape} data-role={role.key} data-brand={paint.brand || ''} className={cx(styles.tile, dragging && styles.dragging, oldHex && styles.justDropped)} style={{ background: paint.hex }}>
      {oldHex && <i className={styles.leave} key={oldHex} style={{ background: oldHex }} aria-hidden="true" />}
      <button className={styles.main} onClick={() => setChoosing(c => !c)} aria-expanded={choosing}
        aria-label={`${role.bar}: ${paint.name}${paint.brandName ? ` by ${paint.brandName}` : ''}. Change, shade or keep`}>
        <span>{role.bar}</span><strong title={paint.name}>{paint.name}</strong>{paint.brandName && <small className={styles.brand}>{paint.brandName}</small>}
      </button>
      {tunable && <button className={styles.tune} onClick={on.tune} aria-label={`Tune ${name} colour`} title="Lighter, darker, warmer or cooler">
        <TuneIcon /><span>Tune</span>
      </button>}
      <button type="button" className={styles.menuButton} onClick={() => setChoosing(c => !c)} aria-expanded={choosing}
        aria-label={`Options for ${name}`} title="Options"><MenuIcon /></button>
      {choosing && <TileChoices name={name} locked={locked} canShade={tunable} canPreview={!!paint.id} canRemove={canRemove(role, why)}
        on={on} onClose={() => setChoosing(false)} />}
      {paint.id && <button className={styles.preview} onClick={on.preview} aria-label={`Preview ${paint.name}`} title="See this colour's details">Preview</button>}
      <div className={styles.tools}>
        <button className={styles.handle} aria-label={`Move ${name}`} title="Drag to move, or use the arrow keys"
          onPointerDown={e => { e.preventDefault(); on.startDrag() }}
          onKeyDown={e => { const d = ARROW_STEPS[e.key]; if (d) { e.preventDefault(); on.moveBy(d) } }}><DragIcon /></button>
        <WhyChosen role={role} why={why} />
        <LockButton role={role} locked={locked} onToggle={on.toggleLock} />
      </div>
      {canRemove(role, why) && <button className={styles.bin} onClick={on.remove} aria-label={`Remove ${name}`} title={`Remove ${name}`}><BinIcon /></button>}
    </div>
  )
}
