import { TopBar } from './TopBar.jsx'

// Shown once, on a first visit to the colour page: what the tool does before you begin.
export function Primer({ navigate, onStart, onExample }) {
  return (
    <div className="app-shell">
      <TopBar navigate={navigate} withNav={false} />
      <main className="primer">
        <p className="eyebrow">Before you begin</p>
        <h1>Choose a colour, then build a room scheme</h1>
        <p>Colour has three useful parts: hue, lightness and strength. Light changes how paint looks, and a screen cannot reproduce every pigment or finish.</p>
        <p>This tool compares named paints, produces a 60-30-10 scheme and keeps the results behind plain-language labels. You can still see the measurements in Expert mode.</p>
        <div className="primer-actions">
          <button className="primary" onClick={onStart}>Start</button>
          <button onClick={onExample}>See an example</button>
          <a href="#about" onClick={() => navigate('about')}>Learn more</a>
        </div>
        <p className="screen-note">Screen colours are indicative. Compare physical samples in the room before painting.</p>
      </main>
    </div>
  )
}
