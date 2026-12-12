import { CogIcon, PaintTinIcon } from '../ui/icons.jsx'
import styles from './TopBar.module.css'

function BrandButton({ navigate }) {
  return (
    <button className={styles.brand} onClick={() => navigate('colour')} aria-label="Paint Colour Finder, home">
      <PaintTinIcon />
      <span className={styles.wordmark}><span>Paint</span> <span>Colour</span> <span>Finder</span></span>
    </button>
  )
}

// The header: Explore (the fan deck and search on their own), Swatches, About and Settings.
// With no nav (the primer), just the name. bookRef is the Swatches link, where taken cards fly to.
export function TopBar({ route, navigate, bookCount, bookRef, withNav = true }) {
  return (
    <header className={styles.bar}>
      <BrandButton navigate={navigate} />
      {withNav && <nav className={styles.nav} aria-label="Main navigation">
        <button className={styles.book} onClick={() => navigate('browse')} aria-current={route === 'browse' ? 'page' : undefined}>Explore</button>
        <button ref={bookRef} className={styles.book} onClick={() => navigate('saved')} aria-current={route === 'saved' ? 'page' : undefined}
          aria-label={bookCount ? `Swatches (${bookCount})` : 'Swatches'}>
          Swatches{bookCount > 0 && <span className={styles.count} aria-hidden="true">{bookCount}</span>}
        </button>
        <button className={styles.about} onClick={() => navigate('about')}>About</button>
        <button onClick={() => navigate('settings')} aria-label="Settings"><span className={styles.text}>Settings</span><span className={styles.icon}><CogIcon /></span></button>
      </nav>}
    </header>
  )
}
