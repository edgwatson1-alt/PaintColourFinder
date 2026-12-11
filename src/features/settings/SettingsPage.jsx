import { useState } from 'react'
import { removeAllAppData } from '../../data/storage.js'

// Wipe everything saved in this browser, then start again from the first page.
function resetAllData() {
  removeAllAppData()
  window.location.hash = ''
  try { window.location.reload() } catch { /* not available in tests */ }
}

function YourBrands({ brands }) {
  const { allBrands, shopIds } = brands
  return (
    <fieldset className="my-brands"><legend>Your brands</legend>
      <p>Only the brands you tick appear anywhere: search, the fan deck, schemes and suggestions. Untick any you don't want to see.</p>
      <div className="brand-chips">{allBrands.map(b => {
        const on = shopIds.includes(b.id)
        // The last brand can't be unticked: something must be shown.
        return <label key={b.id} className={on ? 'checked' : ''}><input type="checkbox" checked={on} disabled={on && shopIds.length === 1} onChange={() => brands.toggleMine(b.id)} />{b.name}</label>
      })}</div>
      {shopIds.length < allBrands.length && <button onClick={brands.showAllMine}>Show all brands</button>}
    </fieldset>
  )
}

function ResetData() {
  const [confirming, setConfirming] = useState(false)
  return (
    <section className="reset-data" aria-labelledby="reset-heading"><h2 id="reset-heading">Reset all data</h2>
      <p>Clear everything this site has saved in this browser and start again.</p>
      {!confirming
        ? <button className="danger" onClick={() => setConfirming(true)}>Reset all data</button>
        : <div className="reset-warning" role="alert">
          <p><strong>Warning: all your saved colours will be lost.</strong> This deletes every card and scheme in your swatch book, your chosen colour and your room answers. It can't be undone.</p>
          <div className="reset-actions"><button className="danger" onClick={resetAllData}>Yes, delete everything</button><button onClick={() => setConfirming(false)}>Cancel</button></div></div>}
    </section>
  )
}

export function SettingsPage({ expert, setExpert, brands }) {
  return (
    <section><p className="eyebrow">Settings</p><h1>Settings</h1>
      <label className="setting"><input type="checkbox" checked={expert} onChange={() => setExpert(v => !v)} /> Expert mode</label>
      <fieldset className="surround"><legend>Swatch surround</legend>{['White', 'Mid-grey', 'Dark'].map(s => <label key={s}><input type="radio" name="surround" /> {s}</label>)}</fieldset>
      <YourBrands brands={brands} />
      <ResetData />
    </section>
  )
}
