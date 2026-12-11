import { LogoIcon } from '../ui/icons.jsx'

function BrandButton({ navigate }) {
  return <button className="brand" onClick={() => navigate('colour')}><LogoIcon /><span>Paint Colour Finder</span></button>
}

// The header. With no nav (the primer), just the name. bookRef is the Swatch book link, where taken cards fly to.
export function TopBar({ route, navigate, bookCount, bookRef, withNav = true }) {
  return (
    <header className="topbar">
      <BrandButton navigate={navigate} />
      {withNav && <nav aria-label="Main navigation">
        <button ref={bookRef} className={`my-paint-link${route === 'saved' ? ' current' : ''}`} onClick={() => navigate('saved')} aria-current={route === 'saved' ? 'page' : undefined}
          aria-label={bookCount ? `Swatch book (${bookCount})` : 'Swatch book'}>
          Swatch book{bookCount > 0 && <span className="nav-count" aria-hidden="true">{bookCount}</span>}
        </button>
        <button className="about-link" onClick={() => navigate('about')}>About</button>
        <button className="settings-link" onClick={() => navigate('settings')} aria-label="Settings"><span className="nav-text">Settings</span><span className="nav-icon" aria-hidden="true">⚙</span></button>
      </nav>}
    </header>
  )
}
