import { TopBar } from './TopBar.jsx'
import layout from './layout.module.css'
import styles from './Primer.module.css'

// Shown once, on a first visit to the colour page: what the tool does before you begin.
export function Primer({ navigate, onStart, onExample }) {
  return (
    <div className={layout.shell}>
      <TopBar navigate={navigate} withNav={false} />

      <main className={styles.primer}>
        <p className="eyebrow">Find a colour scheme that feels like home</p>
        <p></p>
        <p className={styles.lead}><br></br>Finding a series of colours that work in your space can be overwhelming. Often finding one colour you like is easy, but to build a full colour scheme that goes with it is not. This tool helps you explore options using colour theory and create a harmonious scheme.</p>
        <p className={styles.lead}>You can save colours as you go along to your swatch book and build a library of swatches, as you would in a paint shop. Colours can be shown full screen to help you visualize them in your space.</p>


        <div className={styles.actions}>
          <button className="primary" onClick={onStart}>Start</button>
          <button className="pill" onClick={onExample}>See an example</button>
          <a href="#about" onClick={() => navigate('about')}>Learn more</a>
        </div>
        <p className="screen-note">Screen colours are indicative and will change in the light. As soon as you find colours you like, get physical samples to compare them in the actual light of the room.</p>
      </main>
    </div>
  )
}
