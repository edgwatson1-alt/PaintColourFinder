import { LogoIcon } from '../ui/icons.jsx'
import styles from './TopBar.module.css'

function BrandButton({ navigate }) {
  return <button className={styles.brand} onClick={() => navigate('colour')}><LogoIcon /><span>Paint Colour Finder</span></button>
}

// The header. With no nav (the primer), just the name. bookRef is the Swatch book link, where taken cards fly to.
export function TopBar({ route, navigate, bookCount, bookRef, withNav = true }) {
  return (
    <header className={styles.bar}>
      <BrandButton navigate={navigate} />
      {withNav && <nav className={styles.nav} aria-label="Main navigation">
        <button ref={bookRef} className={styles.book} onClick={() => navigate('saved')} aria-current={route === 'saved' ? 'page' : undefined}
          aria-label={bookCount ? `Swatch book (${bookCount})` : 'Swatch book'}>
          Swatch book{bookCount > 0 && <span className={styles.count} aria-hidden="true">{bookCount}</span>}
        </button>
        <button className={styles.about} onClick={() => navigate('about')}>About</button>
        <button onClick={() => navigate('settings')} aria-label="Settings"><span className={styles.text}>Settings</span><span className={styles.icon} aria-hidden="true">⚙</span></button>
      </nav>}
    </header>
  )
}
