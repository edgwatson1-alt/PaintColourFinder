import { useState } from 'react'
import { NOTABLE_RELEASES } from '../../data/releases.js'
import { removeAllAppData } from '../../data/storage.js'
import { cx } from '../../ui/cx.js'
import chips from '../../ui/chips.module.css'
import styles from './SettingsPage.module.css'

// Wipe everything saved in this browser, then start again from the first page.
function resetAllData() {
  removeAllAppData()
  window.location.hash = ''
  try { window.location.reload() } catch { /* not available in tests */ }
}

function YourBrands({ brands }) {
  const { allBrands, shopIds } = brands
  return (
    <fieldset className={styles.card}><legend>Your brands</legend>
      <p>Only the brands you tick appear anywhere: search, the fan deck, schemes and suggestions. Untick any you don't want to see.</p>
      <div className={chips.chips}>{allBrands.map(b => {
        const on = shopIds.includes(b.id)
        // The last brand can't be unticked: something must be shown.
        return <label key={b.id} className={on ? chips.checked : undefined}><input type="checkbox" checked={on} disabled={on && shopIds.length === 1} onChange={() => brands.toggleMine(b.id)} />{b.name}</label>
      })}</div>
      {shopIds.length < allBrands.length && <button className="pill" onClick={brands.showAllMine}>Show all brands</button>}
    </fieldset>
  )
}

// A warning triangle, for the reset warning.
function WarningIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 2 1 21h22L12 2Z" fill="#fff" />
      <path d="M12 9v5" stroke="#b3261e" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="12" cy="17.5" r="1.4" fill="#b3261e" />
    </svg>
  )
}

// The second step of a reset: a red warning the user has to confirm.
function ResetWarning({ onCancel }) {
  return (
    <div className={styles.warning} role="alert">
      <p className={styles.warningTitle}><WarningIcon /> Warning: all your saved colours will be lost.</p>
      <p>This deletes every card and scheme in Swatches, your chosen colour and your room answers. It can't be undone.</p>
      <div className={styles.actions}>
        <button className={styles.deleteAll} onClick={resetAllData}>Yes, delete everything</button>
        <button className={styles.cancel} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  )
}

function ResetData() {
  const [confirming, setConfirming] = useState(false)
  return (
    <section className={styles.card} aria-labelledby="reset-heading"><h2 id="reset-heading">Reset all data</h2>
      <p>Clear everything this site has saved in this browser and start again.</p>
      {!confirming
        ? <button className={cx('pill', styles.danger)} onClick={() => setConfirming(true)}>Reset all data</button>
        : <ResetWarning onCancel={() => setConfirming(false)} />}
    </section>
  )
}

// The versions with visible changes, newest first, in a box that scrolls.
function WhatsNew() {
  return (
    <section className={styles.card} aria-labelledby="whats-new-heading"><h2 id="whats-new-heading">What's new?</h2>
      <div className={styles.releases} tabIndex={0} role="region" aria-label="Version history">
        {NOTABLE_RELEASES.map(r => (
          <div key={r.version}>
            <h3>Version {r.version}</h3>
            <ul>{r.changes.map(c => <li key={c}>{c}</li>)}</ul>
          </div>
        ))}
      </div>
    </section>
  )
}

export function SettingsPage({ brands }) {
  return (
    <section><h1>Settings</h1>
      <YourBrands brands={brands} />
      <WhatsNew />
      <ResetData />
    </section>
  )
}
