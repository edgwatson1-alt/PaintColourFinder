import { useEffect, useMemo, useState } from 'react'
import layout from './layout.module.css'
import { KEYS, RETIRED_KEYS, readText, removeKeys, writeText } from '../data/storage.js'
import { LAYOUT_ROLES } from '../domain/swatchBook/swatchBook.js'
import { todaysColour } from '../domain/swatchBook/todaysColour.js'
import * as Session from '../domain/scheme/session.js'
import { useBrandChoice } from '../state/useBrandChoice.js'
import { useHashRoute } from '../state/useHashRoute.js'
import { useInstallNudge } from '../state/useInstallNudge.js'
import { useOverlays } from '../state/useOverlays.js'
import { usePersistentState } from '../state/usePersistentState.js'
import { useSchemeSession } from '../state/useSchemeSession.js'
import { useShadeSteps } from '../state/useShadeSteps.js'
import { useSwatchBook } from '../state/useSwatchBook.js'
import { useTips } from '../state/useTips.js'
import { useToast } from '../state/useToast.js'
import { useIsMobile } from '../ui/useMediaQuery.js'
import { AboutPage } from '../features/about/AboutPage.jsx'
import { ColourPage } from '../features/colour/ColourPage.jsx'
import { usePaintSearch } from '../features/colour/usePaintSearch.js'
import { ExplorePage } from '../features/explore/ExplorePage.jsx'
import { Inspector } from '../features/inspector/Inspector.jsx'
import { ColourPicker } from '../features/picker/ColourPicker.jsx'
import { RoomPage } from '../features/room/RoomPage.jsx'
import { SchemePage } from '../features/scheme/SchemePage.jsx'
import { ColourTuner } from '../features/tuner/ColourTuner.jsx'
import { SettingsPage } from '../features/settings/SettingsPage.jsx'
import { SwatchBookPage } from '../features/swatchBook/SwatchBookPage.jsx'
import { WallPage } from '../features/wall/WallPage.jsx'
import { BackToTop, CompareTray, FullScreenColour, NotFound, SiteFooter, ThumbBar, Toast } from './Overlays.jsx'
import { InstallPrompt } from './InstallPrompt.jsx'
import { Primer } from './Primer.jsx'
import { ProgressSteps } from './ProgressSteps.jsx'
import { TopBar } from './TopBar.jsx'

// The app shell. State lives in hooks (state/ and features/*/use*.js), rules in domain/, and each page
// in features/. This file wires them together: it holds the few things every page shares and
// the actions that move between pages.
export default function App() {
  // --- Shared state ---
  const { route, navigate } = useHashRoute()
  const { toast, notify, dismiss } = useToast()
  const brands = useBrandChoice()
  const { session, update, main, scheme } = useSchemeSession(brands)
  const book = useSwatchBook(notify)
  const [savedSchemes, setSavedSchemes] = usePersistentState(KEYS.savedSchemes, [])
  const [storedView, setColourView] = usePersistentState(KEYS.colourView, 'search')
  const colourView = storedView === 'fan' ? 'fan' : 'search'
  const search = usePaintSearch(brands.browsedPaints, brands.browsedIds)
  const overlays = useOverlays()
  const tips = useTips()
  const isMobile = useIsMobile()
  const installNudge = useInstallNudge()
  const shadeOf = useShadeSteps(brands.browsedPaints)
  const [compare, setCompare] = useState([]) // for this visit only; the swatch book is where colours are kept
  const [expert, setExpert] = useState(false)
  const [primer, setPrimer] = useState(() => readText(KEYS.primer) !== 'done')
  const [showExplore, setShowExplore] = useState(false)
  const [bookTab, setBookTab] = useState('cards')
  const today = useMemo(() => todaysColour(brands.shopPaints), [brands.shopPaints])

  useEffect(() => { removeKeys(RETIRED_KEYS) }, [])
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => { })
  }, [])

  // --- Actions shared by several pages ---
  const openInspector = (paint) => overlays.setInspector(paint)
  const openPicker = (picker) => overlays.setPicker(picker)
  const pickColour = (title, onPick) => openPicker({ title, excludeIds: [], onPick })
  const toggleCompare = (paint) => setCompare(old => old.includes(paint.id) ? old.filter(id => id !== paint.id) : [...old, paint.id].slice(-4))
  // The colour tuner: lighter, darker, warmer, cooler, softer, stronger. By default the tuned paint opens in the inspector.
  const openTuner = (paint, options = {}) => overlays.setTuner({ paint, onPick: openInspector, ...options })
  // One shade lighter (dir 1) or darker (dir -1) along a fixed strip, so back and forward repeat; opens its details.
  const stepShade = (paint, dir) => {
    const next = shadeOf(paint, dir)
    if (next) overlays.setInspector(next)
    else notify(`No ${dir > 0 ? 'lighter' : 'darker'} shade of ${paint.name} in your brands`)
  }
  const choosePaint = (paint) => { update(Session.chooseMain, paint.id); overlays.setInspector(null); navigate('room') }
  const startExample = () => { update(Session.startExample); navigate('scheme') }
  const explore = () => { setShowExplore(true); navigate('explore') }
  const viewSchemes = () => { setBookTab('schemes'); navigate('saved') }
  const layOut = (paints) => { update(Session.layOut, paints, LAYOUT_ROLES); navigate('scheme') }
  const openSaved = (saved) => { update(Session.openSaved, saved); navigate('scheme') }
  // Open the About page at one of its sections, e.g. 'install' or 'privacy'.
  const showAbout = (id) => { navigate('about'); requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView?.()) }
  const showInstallSteps = () => showAbout('install')
  const finishPrimer = () => { setPrimer(false); writeText(KEYS.primer, 'done') }

  const initialRoute = location.hash.slice(1)
  if (primer && (!initialRoute || initialRoute === 'colour')) {
    return <Primer navigate={navigate} onStart={finishPrimer} onExample={startExample} />
  }

  const pageActions = { openInspector, toggleCompare, openTuner, choosePaint, startExample, navigate }
  const activeSchemeId = savedSchemes.some(s => s.id === session.activeSchemeId) ? session.activeSchemeId : ''

  const pages = {
    colour: () => <ColourPage brands={brands} search={search} view={colourView} setView={setColourView} main={main} today={today} book={book} tips={tips} actions={pageActions} />,
    browse: () => <ColourPage standalone brands={brands} search={search} view={colourView} setView={setColourView} main={main} book={book} tips={tips} actions={pageActions} />,
    room: () => <RoomPage main={main} session={session} update={update} pickColour={pickColour} navigate={navigate} />,
    scheme: () => <SchemePage scheme={scheme} session={session} update={update} brands={brands}
      savedSchemes={savedSchemes} setSavedSchemes={setSavedSchemes} tips={tips} expert={expert} isMobile={isMobile}
      actions={{ openPicker, openInspector, openTuner, shadeOf, notify, navigate, explore, viewSchemes }} />,
    explore: () => <ExplorePage main={main} paints={brands.browsedPaints} example={session.example} book={book} actions={pageActions} />,
    wall: () => <WallPage search={search} onOpen={openInspector} navigate={navigate} />,
    about: () => <AboutPage />,
    settings: () => <SettingsPage expert={expert} setExpert={setExpert} brands={brands} />,
    saved: () => <SwatchBookPage tab={bookTab} setTab={setBookTab} book={book} saved={savedSchemes} setSaved={setSavedSchemes} activeSchemeId={activeSchemeId}
      compare={compare} notify={notify} tips={tips}
      actions={{ ...pageActions, stepShade, setFullScreen: overlays.setFullScreen, layOut, openSaved, buildScheme: () => navigate(main ? 'scheme' : 'colour') }} />,
  }
  // Only the app's own pages: an address like #toString must not find an object method.
  const page = Object.hasOwn(pages, route) ? pages[route] : null

  const { inspector, picker, tuner, fullScreen } = overlays
  // A thumb-reach button on phones. Not on the scheme page: its own Explore button is on the page,
  // and a fixed bar there sat over the compass.
  const thumbBar = main && ['explore', 'wall'].includes(route)
  return (
    <div className={layout.shell}>
      <TopBar route={route} navigate={navigate} bookCount={book.count + savedSchemes.length} bookRef={book.navTarget} />
      {route !== 'browse' && <ProgressSteps route={route} navigate={navigate} hasMain={!!main} showExplore={showExplore} />}
      <main className={layout.content}>{page ? page() : <NotFound navigate={navigate} />}</main>

      <CompareTray ids={compare} onOpen={openInspector} onClear={() => setCompare([])} />
      {['colour', 'browse'].includes(route) && !inspector && <BackToTop />}
      {inspector && <Inspector paint={inspector} active={!picker && !tuner && !fullScreen} taken={book.has(inspector.id)} onClose={() => overlays.setInspector(null)}
        onOpen={openInspector} onTune={openTuner} onShade={stepShade} onFullScreen={overlays.setFullScreen} onUse={choosePaint} onTake={book.toggleCard}
        compared={compare.includes(inspector.id)} onCompare={toggleCompare} />}
      {picker && <ColourPicker {...picker} paints={brands.shopPaints} onClose={() => overlays.setPicker(null)} view={colourView} setView={setColourView} />}
      {tuner && <ColourTuner {...tuner} paints={brands.browsedPaints} onClose={() => overlays.setTuner(null)} />}
      {fullScreen && <FullScreenColour paint={fullScreen} onClose={() => overlays.setFullScreen(null)} />}
      <Toast toast={toast} onDismiss={dismiss} />
      <InstallPrompt nudge={installNudge} onHowTo={showInstallSteps} />
      {thumbBar && <ThumbBar label="Choose this colour" onClick={() => navigate('colour')} />}
      <SiteFooter onAbout={showAbout} />
    </div>
  )
}
