import { INSTALL_STEPS } from '../../domain/install.js'
import { FINISHES } from './finishes.js'
import styles from './AboutPage.module.css'

export function AboutPage() {
  return (
    <section className={styles.longform}><p className="eyebrow">Learn</p><h1>About</h1>
      <h2 id="colour">What a colour is</h2>
      <p>Every colour has three parts: its hue (red, blue, green and so on), how light or dark it is, and how strong or muted it is.</p>
      <h2 id="light">Light in a room</h2>
      <p>North-facing rooms get cool, even light. South-facing rooms get warm sun for much of the day. East and west rooms change from morning to evening.</p>
      <h2 id="finishes">Paint finishes</h2>
      <p>The finish is how shiny the dried paint is. Flatter finishes make colour look deeper and softer and hide bumps in the wall; shinier ones look crisper and wipe clean more easily.</p>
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
      <h2 id="privacy">Privacy</h2>
      <p>There are no accounts, adverts or tracking. Your colours, swatches and schemes are saved only in this browser, on this device. Settings has a button that deletes all of it.</p>
      <h2 id="contact">About this site</h2>
      <p>This is a free, non-commercial website. It isn't linked to, or paid by, any paint brand.</p>
      <p>Questions or feedback? Email <a href="mailto:edgwatson1@gmail.com">edgwatson1@gmail.com</a>.</p>
    </section>
  )
}
