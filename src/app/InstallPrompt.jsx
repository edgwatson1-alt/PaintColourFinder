import styles from './InstallPrompt.module.css'

// The one-time question: install the site as an app?
// nudge: from state/useInstallNudge.js. onHowTo opens the install steps on the About page.
export function InstallPrompt({ nudge, onHowTo }) {
  if (!nudge.show) return null
  return (
    <div className={styles.prompt} role="dialog" aria-label="Install as an app">
      <p><strong>Would you like this as an app?</strong> It opens full screen from your home screen and works without a signal.</p>
      <div className={styles.buttons}>
        {nudge.canInstall
          ? <button className="primary" onClick={nudge.install}>Install</button>
          : <button className="primary" onClick={() => { nudge.dismiss(); onHowTo() }}>How to install</button>}
        <button className={styles.later} onClick={nudge.dismiss}>No thanks</button>
      </div>
    </div>
  )
}
