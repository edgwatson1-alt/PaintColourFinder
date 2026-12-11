import { INSTALL_STEPS } from '../../domain/install.js'
import { FINISHES } from './finishes.js'
import styles from './AboutPage.module.css'

export function AboutPage() {
  return (
    <section className={styles.longform}><p className="eyebrow">Learn</p><h1>About</h1>
      <h2 id="colour">What a colour is</h2>
      <p>Hue describes position around a colour wheel. Lightness describes how pale or dark a colour appears. Chroma describes how strong or muted it is. CIELAB expresses these ideas numerically for comparison.</p>
      <h2 id="light">Light in a room</h2>
      <p>North-facing windows receive more diffuse cool light. South-facing windows receive longer direct sun. East and west rooms change noticeably through the day.</p>
      <h2 id="finishes">Paint finishes</h2>
      <p>The finish is how much light the dried paint reflects, called its sheen. The same colour looks different in each finish. The flatter the paint, the more it absorbs and scatters light: colour looks deeper, softer and the same from every angle, and flaws in the wall hide. The shinier the paint, the more it reflects: colour looks lighter and crisper, glare can wash it out, every bump shows, and it wipes clean more easily.</p>
      <dl className={styles.finishes}>
        {FINISHES.map(f => (
          <div key={f.name}>
            <dt>{f.name} <small>{f.sheen} sheen</small></dt>
            <dd><strong>Use it for:</strong> {f.use}</dd>
            <dd><strong>How it looks:</strong> {f.look}</dd>
          </div>
        ))}
      </dl>
      <p>A popular trick is one colour in two finishes: matt on the walls and eggshell or satin on the woodwork. The colour stays the same but the sheen gives a quiet contrast.</p>
      <h2 id="install">Install as an app</h2>
      <p>You can keep Paint Colour Finder on your home screen like an app. It opens full screen and works without a signal.</p>
      <ul>
        <li><strong>Android phone:</strong> {INSTALL_STEPS.android}</li>
        <li><strong>iPhone or iPad:</strong> {INSTALL_STEPS.iphone}</li>
        <li><strong>Computer:</strong> {INSTALL_STEPS.computer}</li>
      </ul>
      <h2 id="limits">Limits of this tool</h2>
      <p>Painted colours vary with pigment, sheen, substrate and the light in the room. Hex values, camera pixels and on-screen matches are indicators only. Compare physical samples side by side.</p>
      <p><a href="https://en.wikipedia.org/wiki/CIELAB_color_space" target="_blank" rel="noreferrer">Read about CIELAB</a></p>
      <h2 id="privacy">Privacy</h2>
      <p>There are no accounts, adverts or tracking. Your colours, swatches and schemes are saved only in this browser, on this device. Settings has a button that deletes all of it.</p>
      <h2 id="contact">About this site</h2>
      <p>This is a free, non-commercial website. It was built to test what AI software development tools can do. It isn't linked to, or paid by, any paint brand.</p>
      <p>Questions or feedback? Email <a href="mailto:edgwatson1@gmail.com">edgwatson1@gmail.com</a>.</p>
    </section>
  )
}
