import { canRemove } from '../../domain/scheme/roles.js'
import { BinIcon, DragIcon, LockIcon, TuneIcon } from '../../ui/icons.jsx'
import { InfoTip } from '../../ui/InfoTip.jsx'
import { cx } from '../../ui/cx.js'
import styles from './SchemeTile.module.css'

const ARROW_STEPS = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }

function WhyChosen({ role, paint, why, expert }) {
  return (
    <InfoTip className={styles.why} id={`why-${role.key}`} label={`how ${role.bar.toLowerCase()} was chosen`} symbol="?">
      {why.method ? <><strong>{why.method}.</strong> {why.reason}</> : 'Chosen to suit your main colour.'}
      {expert && paint.delta > 0 ? ` (${paint.delta.toFixed(1)} ΔE00 from its target)` : ''}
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

// One card of the scheme: tap to swap its colour; − and + for a darker or lighter shade; Tune to nudge it
// lighter, darker, warmer or cooler; drag to reorder;
// lock it so reworks leave it alone; remove it once unlocked.
// on: { swap, tune, shade(dir), preview, startDrag, moveBy(delta), toggleLock, remove }
export function SchemeTile({ role, paint, why, dragging, oldHex, expert, on }) {
  const name = role.bar.toLowerCase()
  const locked = !!why.locked
  return (
    <div data-role={role.key} data-brand={paint.brand || ''} className={cx(styles.tile, dragging && styles.dragging, oldHex && styles.justDropped)} style={{ background: paint.hex }}>
      {oldHex && <i className={styles.leave} key={oldHex} style={{ background: oldHex }} aria-hidden="true" />}
      <button className={styles.main} onClick={on.swap} aria-label={`${role.bar}: ${paint.name}${paint.brandName ? ` by ${paint.brandName}` : ''}. Swap colour`}>
        <em className={styles.swapLabel}>Swap colour</em><span>{role.bar}</span><strong title={paint.name}>{paint.name}</strong>{paint.brandName && <small className={styles.brand}>{paint.brandName}</small>}
      </button>
      {paint.id && <button className={styles.tune} onClick={on.tune} aria-label={`Tune ${name} colour`} title="Lighter, darker, warmer or cooler">
        <TuneIcon /><span>Tune</span>
      </button>}
      {paint.id && <div className={styles.shades} role="group" aria-label={`Shades for ${name}`}>
        <button type="button" onClick={() => on.shade(-1)} aria-label={`Shade darker for ${name}`} title="Shade darker">−</button>
        <button type="button" onClick={() => on.shade(1)} aria-label={`Shade lighter for ${name}`} title="Shade lighter">+</button>
      </div>}
      {paint.id && <button className={styles.preview} onClick={on.preview} aria-label={`Preview ${paint.name}`} title="See this colour's details">Preview</button>}
      <div className={styles.tools}>
        <button className={styles.handle} aria-label={`Move ${name}`} title="Drag to move, or use the arrow keys"
          onPointerDown={e => { e.preventDefault(); on.startDrag() }}
          onKeyDown={e => { const d = ARROW_STEPS[e.key]; if (d) { e.preventDefault(); on.moveBy(d) } }}><DragIcon /></button>
        <WhyChosen role={role} paint={paint} why={why} expert={expert} />
        <LockButton role={role} locked={locked} onToggle={on.toggleLock} />
      </div>
      {canRemove(role, why) && <button className={styles.bin} onClick={on.remove} aria-label={`Remove ${name}`} title={`Remove ${name}`}><BinIcon /></button>}
    </div>
  )
}
