import { TopBar } from './TopBar.jsx'
import layout from './layout.module.css'
import styles from './Primer.module.css'

// Shown once, on a first visit to the colour page: what the tool does before you begin.
export function Primer({ navigate, onStart, onExample }) {
  return (
    <div className={layout.shell}>
      <TopBar navigate={navigate} withNav={false} />
      <main className={styles.primer}>
        <p className="eyebrow">Before you begin</p>
        <h1>Choose a colour, then build a room scheme</h1>
        <p className={styles.lead}>Colour has three useful parts: hue, lightness and strength. Light changes how paint looks, and a screen cannot reproduce every pigment or finish.</p>
        <p className={styles.lead}>This tool compares named paints, produces a 60-30-10 scheme and keeps the results behind plain-language labels. You can still see the measurements in Expert mode.</p>
        <div className={styles.actions}>
          <button className="primary" onClick={onStart}>Start</button>
          <button className="pill" onClick={onExample}>See an example</button>
          <a href="#about" onClick={() => navigate('about')}>Learn more</a>
        </div>
        <p className="screen-note">Screen colours are indicative. Compare physical samples in the room before painting.</p>
      </main>
    </div>
  )
}
