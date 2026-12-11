import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './App.css'
import { BRANDS, PAINTS } from './data/paints'
import { WOOD_COLOURS } from './data/woods'
import { nearest, labelDelta, relatedColours, RELATIONSHIPS } from './colour/engine'
import { nextShade } from './colour/shades'
import { buildScheme, LIGHT } from './colour/scheme'
import { shareSchemeToWhatsApp, SITE_URL } from './share/schemeImage'
import { removeAllAppData, readJSON, readText, removeKeys, writeJSON, writeText } from './storage'
import { useDialogFocus } from './useDialogFocus'
import { roomPreviewPrompt, sharePhotoWithPrompt } from './share/roomPreview'
import { normaliseBook, hasCard, takeCard, returnCard, restoreCard, LAYOUT_ROLES } from './collection/swatchBook'
import { SwatchBook } from './collection/SwatchBookTab'
import { Schemes } from './collection/SchemesTab'
import { newSchemeId, uniqueSchemeName } from './collection/schemeNames'
import { flyCard } from './collection/flyCard'
import { todaysColour } from './collection/todaysColour'
import { FanDeck } from './collection/FanDeck'


const STEPS = [
  ['colour', '1', 'Colour'],
  ['room', '2', 'Room'],
  ['scheme', '3', 'Scheme'],
]

const ORIENTATIONS = {
  N: ['North', 'Cool, diffuse light can make colours look greyer and darker.'],
  NE: ['North-east', 'Cool light, with brief soft sun early on summer mornings.'],
  E: ['East', 'Bright morning sun, then quieter light later in the day.'],
  SE: ['South-east', 'Generous morning sun and softer light by early afternoon.'],
  S: ['South', 'Strong, warm light for much of the day.'],
  SW: ['South-west', 'Warm, stronger afternoon and evening light.'],
  W: ['West', 'Golden late-afternoon and evening light.'],
  NW: ['North-west', 'Cool light for much of the day, with some late summer warmth.'],
}

const KEEPING_KINDS = [
  { kind: 'floor', label: 'Floor' },
  { kind: 'worktop', label: 'Worktop' },
  { kind: 'window', label: 'Window frames' },
  { kind: 'sofa', label: 'Sofa' },
  { kind: 'armchair', label: 'Armchair' },
  { kind: 'curtains', label: 'Curtains' },
  { kind: 'rug', label: 'Rug' },
  { kind: 'table', label: 'Table' },
  { kind: 'cabinets', label: 'Cabinets' },
  { kind: 'furniture', label: 'Other furniture' },
]

// Sections of a scheme. Optional ones can be swapped for another colour or removed.
const SCHEME_ROLES = [
  { key: 'main', bar: 'Walls 60%', table: 'Main' },
  { key: 'secondary', bar: 'Other walls 30%', table: 'Secondary' },
  { key: 'accent', bar: 'Accent 10%', table: 'Accent' },
  { key: 'trim', bar: 'Woodwork', table: 'Trim' },
  { key: 'floor', bar: 'Floor', table: 'Flooring', optional: true },
  { key: 'textile', bar: 'Fabrics', table: 'Soft furnishings', optional: true },
  { key: 'window', bar: 'Windows', table: 'Window frames', optional: true },
  { key: 'cabinets', bar: 'Cabinets', table: 'Kitchen cabinets', optional: true, kitchenOnly: true },
]

// Your room asks one question at a time (progressive disclosure keeps each decision small).
const ROOM_QUESTIONS = [
  { key: 'type', short: 'Room' },
  { key: 'light', short: 'Window faces' },
  { key: 'keeping', short: 'Keeping' },
]

const ROOM_TYPES = ['Living room', 'Kitchen', 'Bedroom', 'Bathroom', 'Dining room', 'Hall / landing', 'Home office', "Children's room"]
const EMPTY_SWAPS = { mainId: '', unlocked: {}, secondary: null, accent: null, trim: null, floor: null, textile: null, window: null, cabinets: null }

// Info button with a tooltip: shows on hover and keyboard focus, toggles on tap.
function InfoTip({ id, label, children, symbol = 'i' }) {
  const [open, setOpen] = useState(false)
  return (
    <span className={`infotip${open ? ' open' : ''}`} onMouseLeave={() => setOpen(false)}>
      <button type="button" className="infotip-button" aria-label={`About ${label}`} aria-describedby={id} aria-expanded={open}
        onClick={() => setOpen(o => !o)} onBlur={() => setOpen(false)} onKeyDown={e => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false) } }}>{symbol}</button>
      <span role="tooltip" id={id} className="infotip-text">{children}</span>
    </span>
  )
}

function DragIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      {[6, 12, 18].flatMap(y => [9, 15].map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" />))}
    </svg>
  )
}

function LockIcon({ locked }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d={locked ? 'M8 11V7a4 4 0 0 1 8 0v4' : 'M8 11V7a4 4 0 0 1 7.5-2'} />
    </svg>
  )
}

const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

// Interactive compass: click a direction for the main window.
function Compass({ value, onChange }) {
  const size = 180, c = size / 2, r = 66
  return (
    <div className="compass-dial" role="radiogroup" aria-label="Which way the main window faces">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" focusable="false">
        <circle cx={c} cy={c} r={r + 18} className="dial-ring" />
        <circle cx={c} cy={c} r={r - 22} className="dial-inner" />
        {value && (() => {
          const a = (COMPASS_POINTS.indexOf(value) * 45 - 90) * Math.PI / 180
          return <line x1={c} y1={c} x2={c + Math.cos(a) * (r - 6)} y2={c + Math.sin(a) * (r - 6)} className="dial-needle" />
        })()}
        <circle cx={c} cy={c} r="5" className="dial-hub" />
      </svg>
      {COMPASS_POINTS.map((p, i) => {
        const a = (i * 45 - 90) * Math.PI / 180
        return <button key={p} type="button" role="radio" aria-checked={value === p} aria-label={`${ORIENTATIONS[p][0]}-facing`}
          className={`dial-point${value === p ? ' active' : ''}${p.length === 1 ? ' major' : ''}`}
          style={{ left: c + Math.cos(a) * r, top: c + Math.sin(a) * r }}
          onClick={() => onChange(value === p ? '' : p)}>{p}</button>
      })}
    </div>
  )
}

const MOBILE_QUERY = '(pointer: coarse) and (max-width: 900px)'
function useMediaQuery(q) {
  const query = () => typeof window.matchMedia === 'function' && window.matchMedia(q).matches
  const [matches, setMatches] = useState(query)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia(q)
    const onChange = () => setMatches(mq.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [q])
  return matches
}
const useIsMobile = () => useMediaQuery(MOBILE_QUERY)

// Take a photo of the room and send it, with a prompt listing the scheme's paints,
// to the user's AI tool to get an idea of how the room would look.
function RoomPreview({ prompt }) {
  const [photo, setPhoto] = useState(null) // { file, url }
  const [status, setStatus] = useState('')
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url) }, [photo])
  const choose = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhoto({ file, url: URL.createObjectURL(file) })
    setStatus('')
  }
  const copyPrompt = () => navigator.clipboard?.writeText(prompt).then(() => true, () => false) ?? Promise.resolve(false)
  const send = async () => {
    const copied = await copyPrompt()
    const result = await sharePhotoWithPrompt(photo.file, prompt)
    if (result === 'shared') setStatus(copied ? 'Sent. The prompt is also copied, so paste it if the app only received the photo.' : 'Sent.')
    else if (result === 'unsupported') setStatus(copied ? 'This phone cannot share photos to apps from here. The prompt is copied: open your AI tool, paste it and attach your photo.' : 'This phone cannot share photos to apps from here. Open your AI tool, attach your photo and paste the prompt below.')
  }
  return (
    <section className="room-preview" aria-labelledby="room-preview-heading">
      <h2 id="room-preview-heading">See it in your room</h2>
      <p>Take a photo of your room and send it to your AI tool with a ready-made prompt listing these paints. It will show roughly how the walls could look.</p>
      <label className="next-button room-preview-photo">
        <input type="file" accept="image/*" capture="environment" onChange={choose} />
        {photo ? 'Retake photo' : 'Take or choose a photo'}
      </label>
      {photo && <>
        <img className="room-preview-thumb" src={photo.url} alt="Your room photo" />
        <button className="next-button" onClick={send}>Send to my AI tool</button>
        {status && <p className="room-preview-status" role="status">{status}</p>}
      </>}
      <details className="room-preview-prompt"><summary>See the prompt</summary><pre>{prompt}</pre></details>
      <p className="screen-note">Your photo only leaves your phone when you send it, and goes to the app you choose. AI images are a rough idea, not an exact colour match.</p>
    </section>
  )
}

// A one-off tip shown on first use. It points down at what comes after it.
function Tip({ children, onDone, arrow = 'left' }) {
  return (
    <div className={`first-tip arrow-${arrow}`} role="note" aria-label="Tip">
      <p><strong>Tip:</strong> {children}</p>
      <button type="button" onClick={onDone}>Got it</button>
    </div>
  )
}

// The logo: a happy tester pot.
function LogoIcon() {
  return (
    <svg className="logo-icon" width="30" height="30" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <g stroke="#2b2622" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <rect x="22" y="38" width="56" height="50" rx="13" fill="#f2b8a8" />
        <path d="M64 40 v14 a4 4 0 0 0 8 0 v-14" fill="#e0583e" />
        <rect x="17" y="24" width="66" height="18" rx="8" fill="#e0583e" />
        <path d="M40 70 q9 8 18 0" fill="none" />
      </g>
      <circle cx="40" cy="60" r="4" fill="#2b2622" /><circle cx="58" cy="60" r="4" fill="#2b2622" />
    </svg>
  )
}

function BinIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
    </svg>
  )
}

const PAGE = 120
const PICKER_FAMILIES = ['all', 'white', 'neutral', 'grey', 'blue', 'green', 'yellow', 'red', 'pink', 'dark']

// Switch between searching for a colour and browsing the fan deck. The choice is remembered.
function ViewToggle({ view, setView }) {
  return (
    <div className="view-toggle" role="group" aria-label="How to browse colours">
      <button type="button" aria-pressed={view === 'search'} onClick={() => setView('search')}><span aria-hidden="true">⌕ </span>Search</button>
      <button type="button" aria-pressed={view === 'fan'} onClick={() => setView('fan')}><span aria-hidden="true">◔ </span>Fan deck</button>
    </div>
  )
}

function ColourPicker({ title, paints, extra, excludeIds = [], currentId, onPick, onClose, view, setView }) {
  const [q, setQ] = useState('')
  const [fam, setFam] = useState('all')
  const dialogRef = useRef(null)
  useDialogFocus(dialogRef, true)
  const term = q.trim().toLowerCase()
  const list = paints.filter(p => (fam === 'all' || p.family === fam) && (!term || `${p.name} ${p.brandName} ${p.code}`.toLowerCase().includes(term)))
  // Thousands of paints: show them a page at a time.
  const [shown, setShown] = useState({ key: '', n: PAGE })
  const listKey = `${term}|${fam}`
  const limit = shown.key === listKey ? shown.n : PAGE
  return (
    <div className="picker-backdrop" onClick={onClose}>
      <div className="picker" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        {/* Pinned: title, view switch, search and families never scroll away or sit under the colours. */}
        <div className="picker-top">
          <div className="picker-head"><h2>{title}</h2><button onClick={onClose}>Cancel</button></div>
          <ViewToggle view={view} setView={setView} />
          {view === 'search' && <>
            <input className="search" aria-label="Filter colours" placeholder="Filter by name, brand or number" value={q} onChange={e => setQ(e.target.value)} autoFocus />
            <div className="family-row" aria-label="Picker families">{PICKER_FAMILIES.map(f => <button key={f} className={fam === f ? 'active' : ''} onClick={() => setFam(f)}>{f === 'all' ? 'All' : f[0].toUpperCase() + f.slice(1)}</button>)}</div>
          </>}
        </div>
        <div className="picker-body">
          {extra && <section className="picker-extra" aria-label={extra.title}>
            <h3>{extra.title}</h3>
            <div className="picker-grid">
              {extra.items.filter(p => !term || p.name.toLowerCase().includes(term)).map(p => {
                const used = excludeIds.includes(p.id)
                return <button key={p.id} disabled={used} title={p.name} onClick={() => { onPick(p); onClose() }}>
                  <i style={{ background: p.hex }} /><span>{p.name}</span><small>{used ? 'In use' : p.brandName}</small>
                </button>
              })}
            </div>
            <h3>Paint colours</h3>
          </section>}
          {view === 'fan'
            ? <FanDeck paints={paints} currentId={currentId} excludeIds={excludeIds} chooseLabel="Choose" onChoose={p => { onPick(p); onClose() }} />
            : <div className="picker-grid">
              {list.slice(0, limit).map(p => {
                const used = excludeIds.includes(p.id)
                return <button key={p.id} disabled={used} title={used ? 'Already used in this scheme' : `${p.name} — ${p.brandName}`} onClick={() => { onPick(p); onClose() }}>
                  <i style={{ background: p.hex }} /><span>{p.name}</span><small>{used ? 'In use' : p.brandName}</small>
                </button>
              })}
              {list.length > limit && <button className="show-more" onClick={() => setShown({ key: listKey, n: limit + PAGE })}>Show more colours ({list.length - limit} more)</button>}
              {!list.length && <p className="empty-small">No colours match.</p>}
            </div>}
        </div>
      </div>
    </div>
  )
}

// How a rework found each colour, from the method's colour-wheel targets (see RELATIONSHIPS).
function wheelStep({ dh = 0, dL = 0 }, from) {
  const hue = dh === 0 ? `the same hue as ${from}` : Math.abs(dh) === 180 ? `the opposite hue to ${from}` : `${Math.abs(dh)}° ${dh > 0 ? 'clockwise' : 'anticlockwise'} round the colour wheel from ${from}`
  const light = dL > 0 ? ', lighter' : dL < 0 ? ', darker' : ''
  return hue + light
}
function reworkHow(key, method, from) {
  const [t0, t1, t2] = method.targets
  if (key === 'secondary') return `Closest paint to ${wheelStep(t0, from)}.`
  if (key === 'accent') return `Closest paint to ${wheelStep(t1, from)}.`
  if (key === 'textile') return `Closest paint to ${wheelStep(t2, from)}, softened for fabrics.`
  if (key === 'cabinets') return `Closest paint to ${wheelStep(t0, from)}, deepened for cabinets.`
  if (key === 'trim') return 'A light neutral, leaning warm or cool to match what you are keeping, for woodwork and ceilings.'
  return ''
}

const FAMILY_ORDER = ['white', 'neutral', 'grey', 'blue', 'green', 'yellow', 'red', 'pink', 'dark']

function Swatch({ paint, selected = false, onOpen, size = 'medium', onCompare, onTake, onShade, compareLabel = 'Compare', taken = false }) {
  if (!paint) return null
  return (
    <article className={`swatch swatch-${size}${selected ? ' selected' : ''}${taken ? ' taken' : ''}`}>
      {taken && <span className="taken-tag">In your swatch book</span>}
      <button className="swatch-colour" style={{ background: paint.hex }} onClick={() => onOpen?.(paint)} aria-label={`Details for ${paint.name}, ${paint.brandName || paint.brand}`} />
      <div className="swatch-caption">
        <strong title={paint.name}>{paint.name}</strong>
        <span>{paint.brandName || paint.brand} {paint.code}</span>
        {paint.undertone && <small>{paint.undertone.relative}, {paint.undertone.strength}</small>}
      </div>
      {onShade && <div className="shade-steps" role="group" aria-label={`Shades of ${paint.name}`}>
        <button type="button" onClick={() => onShade(paint, -1)} aria-label={`Shade darker than ${paint.name}`}><b aria-hidden="true">−</b> Shade darker</button>
        <button type="button" onClick={() => onShade(paint, 1)} aria-label={`Shade lighter than ${paint.name}`}><b aria-hidden="true">+</b> Shade lighter</button>
      </div>}
      <div className="swatch-actions">
        <button type="button" onClick={() => onOpen?.(paint)}>Details</button>
        <button type="button" onClick={() => onCompare?.(paint)}>{compareLabel}</button>
        <button type="button" className="take-card" aria-pressed={taken} aria-label={taken ? `Put back ${paint.name}` : `Take a card of ${paint.name}`} onClick={e => onTake?.(paint, e.currentTarget.closest('.swatch'))}>{taken ? 'Put back' : 'Take a card'}</button>
      </div>
    </article>
  )
}

function App() {
  const [route, setRoute] = useState(location.hash.slice(1) || 'colour')
  const [mainId, setMainId] = useState(() => readText('pc-main'))
  const [orientation, setOrientation] = useState(() => readText('pc-orientation'))
  const [brands, setBrands] = useState(() => readJSON('pc-brands', BRANDS.map(b => b.id)))
  // Your brands (Settings): the only brands shown anywhere. The filters above choose within these.
  const [myBrands, setMyBrands] = useState(() => readJSON('pc-my-brands', BRANDS.map(b => b.id)))
  const [kept, setKept] = useState(() => readJSON('pc-kept', []))
  const [query, setQuery] = useState('')
  const [family, setFamily] = useState('all')
  const [sort, setSort] = useState('family')
  const [inspector, setInspector] = useState(null)
  // Swatch book: paint cards the user has taken. Colours saved with the old Save button move in as loose cards.
  const [book, setBook] = useState(() => normaliseBook(readJSON('pc-swatchbook', null), readJSON('pc-favourites', [])))
  const [paintTab, setPaintTab] = useState('cards')
  const myPaintRef = useRef(null)
  // The compare tray is for this visit only; the swatch book is where colours are kept.
  const [compare, setCompare] = useState([])
  const [expert, setExpert] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [gridShown, setGridShown] = useState({ key: '', n: PAGE })
  // Back to top: shown once you've scrolled a long way down the colours.
  const [scrolledFar, setScrolledFar] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolledFar(window.scrollY > 900)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const resetAllData = () => {
    removeAllAppData()
    window.location.hash = ''
    try { window.location.reload() } catch { /* not available in tests */ }
  }
  const [primer, setPrimer] = useState(() => readText('pc-primer') !== 'done')
  const [showExplore, setShowExplore] = useState(false)
  const [toast, setToast] = useState(null) // { message, undo? }
  const [example, setExample] = useState(false)
  const [exampleSameBrand, setExampleSameBrand] = useState(true)
  // Colour picker: { title, onPick, excludeIds }
  const [picker, setPicker] = useState(null)
  // User swaps for scheme roles, only valid for the main paint they were made on.
  const [swaps, setSwaps] = useState(EMPTY_SWAPS)
  const [roomType, setRoomType] = useState(() => readText('pc-roomtype'))
  const [reworkFor, setReworkFor] = useState('') // mainId the rework applies to
  const [reworkStep, setReworkStep] = useState(0) // which colour-wheel method the rework is on
  const [tileOrder, setTileOrder] = useState(() => readJSON('pc-order', []))
  const [dragging, setDragging] = useState(null)
  const [hasKeeping, setHasKeeping] = useState(() => readText('pc-keeping')) // '', 'yes', 'no'
  const [removedRoles, setRemovedRoles] = useState(() => readJSON('pc-removed', []))
  const [savedSchemes, setSavedSchemes] = useState(() => readJSON('pc-saved', []))
  // The saved scheme being worked on, so Save becomes "Update saved scheme".
  const [activeSchemeId, setActiveSchemeId] = useState(() => readText('pc-active-scheme'))
  const [fullScreen, setFullScreen] = useState(null)
  const [roomQuestion, setRoomQuestion] = useState(0)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [colourView, setColourView] = useState(() => readText('pc-view') === 'fan' ? 'fan' : 'search')
  // First visit: point new users at the Filters button, once.
  // First-use tips: each shows once, one at a time per page, until "Got it" (stored as pc-tip-<id>).
  const [seenTips, setSeenTips] = useState(() => new Set(['filters', 'take', 'fan', 'swap', 'lock', 'rework', 'layout'].filter(id => readText(`pc-tip-${id}`) === 'seen')))
  const doneTip = (id) => { setSeenTips(old => new Set(old).add(id)); writeText(`pc-tip-${id}`, 'seen') }
  const firstTip = (ids) => ids.find(id => !seenTips.has(id))
  const filtersTip = !seenTips.has('filters')
  const dismissFiltersTip = () => doneTip('filters')
  const isMobile = useIsMobile()
  const [lightUnsure, setLightUnsure] = useState(false)
  const questionHeading = useRef(null)
  const questionMoved = useRef(false)
  const inspectorRef = useRef(null)
  useDialogFocus(inspectorRef, !!inspector && !picker && !fullScreen)

  const brandsWithNames = useMemo(() => PAINTS.map(p => ({ ...p, brandName: BRANDS.find(b => b.id === p.brand)?.name || p.brand })), [])
  const main = brandsWithNames.find(p => p.id === mainId)
  // Brand lists are rebuilt from string keys so they keep the same identity between renders.
  const shopKey = (BRANDS.some(b => myBrands.includes(b.id)) ? BRANDS.filter(b => myBrands.includes(b.id)) : BRANDS).map(b => b.id).join('|')
  const shopIds = useMemo(() => shopKey.split('|'), [shopKey])
  const shopBrands = useMemo(() => BRANDS.filter(b => shopIds.includes(b.id)), [shopIds])
  const chosenKey = brands.filter(id => shopIds.includes(id)).join('|')
  const chosenBrands = useMemo(() => chosenKey ? chosenKey.split('|') : [], [chosenKey])
  const effectiveBrands = chosenBrands.length ? chosenBrands : shopIds
  const shopPaints = useMemo(() => brandsWithNames.filter(p => shopIds.includes(p.brand)), [brandsWithNames, shopIds])

  useEffect(() => {
    const onHash = () => setRoute(location.hash.slice(1) || 'colour')
    window.addEventListener('hashchange', onHash)
    window.addEventListener('popstate', onHash)
    return () => { window.removeEventListener('hashchange', onHash); window.removeEventListener('popstate', onHash) }
  }, [])

  useEffect(() => {
    writeText('pc-main', mainId)
    writeText('pc-orientation', orientation)
    writeJSON('pc-brands', brands)
    writeJSON('pc-my-brands', myBrands)
    writeJSON('pc-kept', kept)
  }, [mainId, orientation, brands, myBrands, kept])
  // Clear data from removed features: recently viewed, the remembered compare tray, pasted
  // Instagram links, and the old saved-colours list (now in the swatch book).
  useEffect(() => { removeKeys(['pc-recent', 'pc-compare', 'pc-insta', 'pc-favourites']) }, [])
  useEffect(() => { writeJSON('pc-swatchbook', book) }, [book])
  useEffect(() => { writeText('pc-view', colourView) }, [colourView])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (picker) setPicker(null)
      else if (fullScreen) setFullScreen(null)
      else if (inspector) setInspector(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [picker, fullScreen, inspector])

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => { })
  }, [])

  const navigate = (next) => {
    if (location.hash !== `#${next}`) location.hash = next
    if (next === 'room' && route !== 'room') setRoomQuestion(0)
    setRoute(next)
    window.scrollTo(0, 0)
  }
  // Move between room questions, taking keyboard and screen-reader focus to the new question.
  const goToQuestion = (i) => { questionMoved.current = true; setRoomQuestion(i) }
  useEffect(() => {
    if (questionMoved.current) { questionMoved.current = false; questionHeading.current?.focus() }
  }, [roomQuestion])

  const openInspector = (paint) => {
    setInspector(paint)
  }
  // One shade lighter (dir 1) or darker (dir -1), within the brands being browsed; opens its details.
  const stepShade = (paint, dir) => {
    const next = nextShade(brandsWithNames.filter(p => effectiveBrands.includes(p.brand)), paint, dir)
    if (!next) { notify(`No ${dir > 0 ? 'lighter' : 'darker'} shade of ${paint.name} in your brands`); return }
    setInspector(next)
  }

  const choosePaint = (paint) => {
    setExample(false)
    setActiveSchemeId('') // a new colour starts a new scheme
    setMainId(paint.id)
    setInspector(null)
    navigate('room')
  }

  // Short confirmation with an optional Undo; closes itself after a few seconds.
  const notify = (message, undo, action) => setToast({ message, undo, action, at: Date.now() })
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(timer)
  }, [toast])

  // Take a card (into the swatch book), or put it back.
  const toggleCard = (paint, fromEl) => {
    const index = book.cards.findIndex(c => c.id === paint.id)
    if (index >= 0) {
      const card = book.cards[index]
      setBook(b => returnCard(b, paint.id))
      notify(`${paint.name} put back`, () => setBook(b => restoreCard(b, card, index)))
      return
    }
    setBook(b => takeCard(b, paint.id))
    flyCard(fromEl, paint.hex, myPaintRef.current)
    notify(`${paint.name} is in your swatch book`, () => setBook(b => returnCard(b, paint.id)))
  }

  const toggleCompare = (paint) => {
    setCompare(old => {
      if (old.includes(paint.id)) return old.filter(id => id !== paint.id)
      return [...old, paint.id].slice(-4)
    })
  }

  const searchResults = useMemo(() => {
    let list = brandsWithNames.filter(p => effectiveBrands.includes(p.brand))
    if (query.trim()) {
      const q = query.trim().toLowerCase()
      const compactQuery = q.replace(/[^a-z0-9]/g, '')
      list = list.filter(p => {
        const haystack = `${p.name} ${p.brandName} ${p.code}`.toLowerCase()
        const compactHaystack = haystack.replace(/[^a-z0-9]/g, '')
        return haystack.includes(q)
          || compactHaystack.includes(compactQuery)
          || p.family.includes(q)
          || p.undertone?.family?.includes(q)
      })
    }
    if (family !== 'all') list = list.filter(p => p.family === family)
    // By family: families in the usual order, each running from light to dark like a colour strip.
    if (sort === 'family') list = [...list].sort((a, b) => (FAMILY_ORDER.indexOf(a.family) - FAMILY_ORDER.indexOf(b.family)) || (b.lab[0] - a.lab[0]))
    if (sort === 'light') list = [...list].sort((a, b) => b.lab[0] - a.lab[0])
    if (sort === 'dark') list = [...list].sort((a, b) => a.lab[0] - b.lab[0])
    if (sort === 'brand') list = [...list].sort((a, b) => a.brandName.localeCompare(b.brandName))
    return list
  }, [query, family, sort, effectiveBrands, brandsWithNames])

  const gridKey = `${query}|${family}|${sort}|${effectiveBrands.join(',')}`
  const gridLimit = gridShown.key === gridKey ? gridShown.n : PAGE

  const keepingOn = hasKeeping === 'yes'
  const activeKept = useMemo(() => (keepingOn ? kept : []), [keepingOn, kept])
  const scheme = useMemo(() => {
    if (!main) return null
    const scope = brandsWithNames.filter(p => example && exampleSameBrand ? p.brand === main.brand : effectiveBrands.includes(p.brand))
    const pool = scope.some(p => p.id !== main.id) ? scope : shopPaints.length > 1 ? shopPaints : brandsWithNames
    const mine = swaps.mainId === main.id
    const pins = mine ? Object.fromEntries(Object.entries(swaps).filter(([k, v]) => k !== 'mainId' && k !== 'unlocked' && v)) : {}
    const unlocked = mine ? swaps.unlocked || {} : {}
    const step = reworkFor === main.id ? reworkStep : 0
    const built = buildScheme({ main, pool, kept: activeKept, pins, unlocked, roomType, orientation, reworkStep: step })
    return { ...built.roles, why: built.why, method: built.method, anchors: built.anchors, reworked: step > 0 }
  }, [main, effectiveBrands, activeKept, brandsWithNames, shopPaints, example, exampleSameBrand, swaps, roomType, reworkFor, reworkStep, orientation])

  useEffect(() => { writeJSON('pc-removed', removedRoles) }, [removedRoles])

  // Mood board: when a role's colour changes on the scheme page, the old card slides off and the new one drops in.
  const lastHexes = useRef({})
  const [changed, setChanged] = useState({}) // role -> old hex, while its animation plays
  const hexSignature = scheme ? SCHEME_ROLES.map(r => `${r.key}:${scheme[r.key]?.hex || ''}`).join('|') : ''
  useEffect(() => {
    if (route !== 'scheme' || !hexSignature) { lastHexes.current = {}; return }
    const now = Object.fromEntries(hexSignature.split('|').map(x => x.split(':')))
    const old = lastHexes.current
    lastHexes.current = now
    const moved = Object.fromEntries(Object.keys(now).filter(k => old[k] && now[k] && old[k] !== now[k]).map(k => [k, old[k]]))
    if (!Object.keys(moved).length) return
    setChanged(moved)
    const t = setTimeout(() => setChanged({}), 700)
    return () => clearTimeout(t)
  }, [hexSignature, route])
  const visibleRoles = SCHEME_ROLES.filter(r => scheme?.[r.key] && !removedRoles.includes(r.key) && (!r.kitchenOnly || roomType === 'Kitchen'))
    .map((r, i) => ({ r, i, pos: tileOrder.indexOf(r.key) })).sort((a, b) => (a.pos < 0 ? 100 + a.i : a.pos) - (b.pos < 0 ? 100 + b.i : b.pos)).map(x => x.r)
  useEffect(() => { writeJSON('pc-order', tileOrder) }, [tileOrder])
  // Reorder tiles: keys are role keys; works on the visible order so moves feel natural.
  const moveRoleTo = (key, targetKey) => setTileOrder(() => {
    const order = visibleRoles.map(r => r.key).filter(k => k !== key)
    const at = order.indexOf(targetKey)
    if (at < 0) return visibleRoles.map(r => r.key)
    const from = visibleRoles.findIndex(r => r.key === key), to = visibleRoles.findIndex(r => r.key === targetKey)
    order.splice(from < to ? at + 1 : at, 0, key)
    return order
  })
  useEffect(() => {
    if (!dragging) return
    const onMove = (e) => {
      const k = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-role]')?.getAttribute('data-role')
      if (k && k !== dragging) moveRoleTo(dragging, k)
    }
    const onUp = () => setDragging(null)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp) }
  })
  const moveRole = (key, delta) => {
    const keys = visibleRoles.map(r => r.key), i = keys.indexOf(key), j = i + delta
    if (i < 0 || j < 0 || j >= keys.length) return
    moveRoleTo(key, keys[j])
  }
  useEffect(() => { writeText('pc-roomtype', roomType) }, [roomType])
  const schemeIds = (except) => visibleRoles.filter(r => r.key !== except && scheme[r.key].id).map(r => scheme[r.key].id)
  const currentPins = (old) => (old.mainId === mainId ? old : { ...EMPTY_SWAPS, mainId })
  const swapRole = (role, label) => setPicker({
    title: `Swap ${label.toLowerCase()} colour`,
    excludeIds: schemeIds(role),
    currentId: scheme[role]?.id,
    extra: role === 'floor' ? { title: 'Common wood floors', items: WOOD_COLOURS } : null,
    onPick: (paint) => {
      if (role === 'main') {
        // New basis colour: keep the user's locked colours, move them to the new main.
        setSwaps(old => ({ ...currentPins(old), mainId: paint.id }))
        setMainId(paint.id)
        setExample(false)
        return
      }
      setSwaps(old => ({ ...currentPins(old), [role]: paint }))
    },
  })
  // Every colour is either locked or unlocked. Your main colour and kept items start locked;
  // unlocking them lets reworks change them. Anything else is locked by pinning the colour showing.
  const toggleLock = (role) => setSwaps(old => {
    const pins = currentPins(old)
    if (scheme.why[role]?.startsLocked && !pins[role]) {
      const unlocked = pins.unlocked || {}
      return { ...pins, unlocked: { ...unlocked, [role]: !unlocked[role] } }
    }
    return { ...pins, [role]: pins[role] ? null : scheme[role] }
  })
  const rework = () => {
    setReworkStep(s => (reworkFor === mainId ? s : 0) + 1)
    setReworkFor(mainId)
  }
  const undoRework = () => { setReworkFor(''); setReworkStep(0) }
  useEffect(() => { writeText('pc-keeping', hasKeeping) }, [hasKeeping])
  // Shade lighter / darker on a scheme card: the next shade of that colour (see colour/shades.js),
  // never one already used elsewhere in the scheme. It's pinned in place, like a swap.
  const stepRoleShade = (role, dir) => {
    const current = scheme[role]
    const pool = brandsWithNames.filter(p => effectiveBrands.includes(p.brand) && !schemeIds(role).includes(p.id))
    const next = nextShade(pool, current, dir)
    if (!next) { notify(`No ${dir > 0 ? 'lighter' : 'darker'} shade of ${current.name} in your brands`); return }
    if (role === 'main') { setSwaps(old => ({ ...currentPins(old), mainId: next.id })); setMainId(next.id); setExample(false); return }
    setSwaps(old => ({ ...currentPins(old), [role]: next }))
  }
  const removeRole = (role) => setRemovedRoles(old => old.includes(role) ? old : [...old, role])
  const restoreRole = (role) => setRemovedRoles(old => old.filter(r => r !== role))

  // Saved schemes: everything needed to reopen a scheme, plus a colour snapshot for the preview.
  useEffect(() => { writeJSON('pc-saved', savedSchemes) }, [savedSchemes])
  const snapshotScheme = () => ({
    mainId, orientation, kept, hasKeeping, removedRoles, example, exampleSameBrand, roomType, reworkStep: reworkFor === mainId ? reworkStep : 0,
    swaps: swaps.mainId === mainId ? swaps : null,
    sections: visibleRoles.map(r => ({ role: r.bar, name: scheme[r.key].name, hex: scheme[r.key].hex })),
    savedAt: new Date().toISOString(),
  })
  useEffect(() => { writeText('pc-active-scheme', activeSchemeId) }, [activeSchemeId])
  const activeScheme = savedSchemes.find(s => s.id === activeSchemeId)
  const viewSchemes = () => { setPaintTab('schemes'); navigate('saved') }
  const saveNewScheme = () => {
    if (!scheme) return
    const name = uniqueSchemeName(`${roomType || 'My room'} – ${scheme.main.name}`, savedSchemes)
    const id = newSchemeId()
    const previous = activeSchemeId
    setSavedSchemes(old => [...old, { id, name, ...snapshotScheme() }])
    setActiveSchemeId(id)
    notify(`Saved to Schemes in your swatch book as ${name}`, () => { setSavedSchemes(old => old.filter(s => s.id !== id)); setActiveSchemeId(previous) }, { label: 'View', run: viewSchemes })
  }
  const updateSavedScheme = () => {
    if (!scheme || !activeScheme) return
    const before = activeScheme
    setSavedSchemes(old => old.map(s => s.id === before.id ? { ...s, ...snapshotScheme() } : s))
    notify(`${before.name} updated`, () => setSavedSchemes(old => old.map(s => s.id === before.id ? before : s)), { label: 'View', run: viewSchemes })
  }
  const openSavedScheme = (s) => {
    setMainId(s.mainId)
    setOrientation(s.orientation || '')
    setKept(s.kept || [])
    setRemovedRoles(s.removedRoles || [])
    setSwaps(s.swaps || EMPTY_SWAPS)
    setExample(!!s.example)
    setExampleSameBrand(s.exampleSameBrand ?? true)
    setRoomType(s.roomType || '')
    setHasKeeping(s.hasKeeping ?? (s.kept?.length ? 'yes' : ''))
    setReworkFor(s.reworkStep || s.reworked ? s.mainId : '')
    setReworkStep(s.reworkStep || (s.reworked ? 1 : 0))
    setActiveSchemeId(s.id)
    navigate('scheme')
  }
  const chooseLikedColour = () => setPicker({
    title: 'Choose a colour you like',
    excludeIds: [],
    onPick: (paint) => { setMainId(paint.id); setExample(false) },
  })
  const startKeeping = (kind) => setPicker({
    title: `Closest colour for your ${kind.label.toLowerCase()}`,
    excludeIds: [],
    onPick: (paint) => setKept(old => [...old, { name: kind.label, kind: kind.kind, hex: paint.hex, lab: paint.lab, matchName: `${paint.name} (${paint.brandName})` }]),
  })

  const paintsById = useMemo(() => new Map(brandsWithNames.map(p => [p.id, p])), [brandsWithNames])
  const today = useMemo(() => todaysColour(shopPaints), [shopPaints])
  // The fan deck shows every paint from the chosen brands (search words and families apply to the search view).
  const brandKey = effectiveBrands.join('|')
  const brandChips = <fieldset className="brand-chips"><legend>Brands</legend>{shopBrands.map(b => <label key={b.id} className={effectiveBrands.includes(b.id) ? 'checked' : ''}><input type="checkbox" checked={brands.includes(b.id)} onChange={() => setBrands(old => old.includes(b.id) ? old.filter(x => x !== b.id) : [...old, b.id])} />{b.name}</label>)}</fieldset>
  const fanPaints = useMemo(() => brandsWithNames.filter(p => brandKey.split('|').includes(p.brand)), [brandsWithNames, brandKey])
  const myPaintCount = book.cards.filter(c => paintsById.has(c.id)).length + savedSchemes.length
  // Lay out a scheme from swatch-book cards: the first is the main walls, the rest are locked into the next roles.
  const layOutScheme = (paints) => {
    const [first, ...rest] = paints
    const roles = LAYOUT_ROLES.slice(1, rest.length + 1)
    const pins = Object.fromEntries(roles.map((role, i) => [role, rest[i]]))
    setMainId(first.id)
    setExample(false)
    setRemovedRoles(old => old.filter(r => !roles.includes(r)))
    setSwaps({ ...EMPTY_SWAPS, ...pins, mainId: first.id })
    setActiveSchemeId('')
    setReworkFor(''); setReworkStep(0)
    navigate('scheme')
  }

  const families = ['all', 'white', 'neutral', 'grey', 'blue', 'green', 'yellow', 'red', 'pink', 'dark']

  const finishExample = () => {
    setActiveSchemeId('')
    setExample(true)
    setExampleSameBrand(true)
    setMainId('farrow-ball-hague-blue')
    setOrientation('N')
    navigate('scheme')
  }

  const anotherExample = () => {
    const pool = brandsWithNames.filter(p => effectiveBrands.includes(p.brand) && p.id !== mainId)
    const candidates = pool.length ? pool : shopPaints.filter(p => p.id !== mainId)
    const pick = candidates[Math.floor(Math.random() * candidates.length)]
    const directions = Object.keys(ORIENTATIONS)
    setExample(true)
    if (pick) setMainId(pick.id)
    setOrientation(directions[Math.floor(Math.random() * directions.length)])
  }

  const initialHash = location.hash.slice(1)
  if (primer && (!initialHash || initialHash === 'colour')) {
    return (
      <div className="app-shell">
        <header className="topbar"><button className="brand" onClick={() => navigate('colour')}><LogoIcon /><span>Paint Colour Finder</span></button></header>
        <main className="primer">
          <p className="eyebrow">Before you begin</p>
          <h1>Find the perfect colour scheme</h1>
          <p>Finding a colour that works in your space can be challenging. Often finding one colour you like is easy, but it's challenging to build a full colour scheme that goes with it. This tool helps you explore options using colour theory and create a harmonious scheme. </p>
            
            <p> You can save colours as you go along to your swatch book and build a library of swatches, as you would in a paint shop.</p>
          <div className="primer-actions">
            <button className="primary" onClick={() => { setPrimer(false); writeText('pc-primer', 'done') }}>Start</button>
            <button onClick={finishExample}>See an example</button>
            <a href="#about" onClick={() => navigate('about')}>Learn more</a>
          </div>
          <p className="screen-note">Screen colours are indicative. Compare physical samples in the room before painting.</p>
        </main>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => navigate('colour')}><LogoIcon /><span>Paint Colour Finder</span></button>
        <nav aria-label="Main navigation">
          <button ref={myPaintRef} className={`my-paint-link${route === 'saved' ? ' current' : ''}`} onClick={() => navigate('saved')} aria-current={route === 'saved' ? 'page' : undefined}
            aria-label={myPaintCount ? `Swatch book (${myPaintCount})` : 'Swatch book'}>
            Swatch book{myPaintCount > 0 && <span className="nav-count" aria-hidden="true">{myPaintCount}</span>}
          </button>
          <button className="about-link" onClick={() => navigate('about')}>About</button>
          <button className="settings-link" onClick={() => navigate('settings')} aria-label="Settings"><span className="nav-text">Settings</span><span className="nav-icon" aria-hidden="true">⚙</span></button>
        </nav>
      </header>

      <nav className="progress" aria-label="Progress">
        <ol className="steps">
          {STEPS.map(([key, n, label], i) => {
            const done = key === 'colour' ? !!main : key === 'room' ? !!main && (route === 'scheme' || route === 'explore') : false
            const current = route === key
            return <li key={key} className={`${current ? 'current' : ''}${done ? ' done' : ''}`}>
              {i > 0 && <span className="step-line" aria-hidden="true" />}
              <button onClick={() => navigate(key)} aria-current={current ? 'step' : undefined}>
                <b aria-hidden="true">{done && !current ? '✓' : n}</b> {label}{done && !current && <span className="sr-only"> (done)</span>}
              </button>
            </li>
          })}
          {showExplore && <li className={route === 'explore' ? 'current' : ''}><span className="step-line" aria-hidden="true" /><button onClick={() => navigate('explore')} aria-current={route === 'explore' ? 'step' : undefined}><b aria-hidden="true">4</b> Explore</button></li>}
        </ol>
      </nav>

      <main className="content">
        {route === 'colour' && (
          <section>
            <div className="step-heading"><div><p className="eyebrow">Step 1</p><h1>A colour you like</h1></div><button onClick={finishExample}>See an example</button></div>
            {today && <aside className="todays-colour" aria-label="Today's colour">
              <button className="todays-chip" style={{ background: today.hex }} onClick={() => openInspector(today)} aria-label={`Details for ${today.name}, ${today.brandName}`} />
              <div className="todays-text"><span className="todays-sign">Today's colour</span><strong>{today.name}</strong><small>{today.brandName} {today.code}</small></div>
              <div className="todays-actions">
                <button className="take-card" aria-pressed={hasCard(book, today.id)} onClick={e => toggleCard(today, e.currentTarget.closest('.todays-colour')?.querySelector('.todays-chip'))}>{hasCard(book, today.id) ? 'Put back' : 'Take a card'}</button>
                <button onClick={() => choosePaint(today)}>Start a scheme</button>
              </div>
            </aside>}
            <ViewToggle view={colourView} setView={setColourView} />
            {colourView === 'search' && <>
              <label className="search-label" htmlFor="paint-search">Search by name or number</label>
              <input id="paint-search" className="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Try Hague, Red 03 or No. 30" />
              <div className="family-row" aria-label="Colour families">{families.map(f => <button key={f} className={family === f ? 'active' : ''} onClick={() => setFamily(f)}>{f === 'all' ? 'All' : f[0].toUpperCase() + f.slice(1)}</button>)}</div>
            </>}
            {(() => {
              // Brands, sort and the colour wall are used less often, so they sit behind one Filters button.
              const active = (chosenBrands.length && chosenBrands.length < shopIds.length ? 1 : 0) + (sort !== 'family' ? 1 : 0)
              return <div className="grid-tools">
                <span>{colourView === 'fan' ? fanPaints.length : searchResults.length} colours</span>
                <button className="filters-toggle" aria-expanded={filtersOpen} aria-controls="more-filters" onClick={() => { setFiltersOpen(o => !o); if (filtersTip) dismissFiltersTip() }}>
                  Filters{active ? ` (${active})` : ''} <span aria-hidden="true">{filtersOpen ? '▴' : '▾'}</span>
                </button>
                {filtersTip && !filtersOpen && <div className="coachmark" role="note" aria-label="Tip">
                  <p><strong>Tip:</strong> filter by brand, sort the colours or open the colour wall here.</p>
                  <button type="button" onClick={dismissFiltersTip}>Got it</button>
                </div>}
              </div>
            })()}
            {filtersOpen && <div className="more-filters" id="more-filters">
              <div className="filter-row">
                {colourView !== 'fan' && brandChips}
                <button onClick={() => setBrands(shopIds)}>All brands</button>
                {main && <button onClick={() => setBrands([main.brand])}>Same brand only</button>}
              </div>
              <div className="filter-row">
                <label>Sort <select value={sort} onChange={e => setSort(e.target.value)}><option value="family">By family, light to dark</option><option value="light">Light to dark</option><option value="dark">Dark to light</option><option value="brand">By brand</option></select></label>
                <button onClick={() => navigate('wall')}>Paint-shop colour wall</button>
              </div>
            </div>}
            {main && <div className={`next-bar${filtersOpen ? ' static' : ''}`} role="region" aria-label="Next step">
              <span><i className="bezel" style={{ '--swatch': main.hex }} aria-hidden="true" /><span><small>Your colour</small><strong>{main.name}</strong><small>{main.brandName}</small></span></span>
              <button className="next-button" onClick={() => navigate('room')}>Next: your room <span aria-hidden="true">→</span></button>
            </div>}
            {colourView === 'fan' && <div className="fan-brands">{brandChips}{chosenBrands.length > 0 && chosenBrands.length < shopIds.length && <button onClick={() => setBrands(shopIds)}>All brands</button>}</div>}
            {(() => {
              const t = firstTip(['filters', colourView === 'fan' ? 'fan' : 'take'])
              if (t === 'take') return <Tip onDone={() => doneTip('take')}>like a colour? Tap <strong>Take a card</strong> to keep it in your swatch book. Tap the colour itself for its details.</Tip>
              if (t === 'fan') return <Tip onDone={() => doneTip('fan')}>tap any card in the fan to see the paints behind it, with their brands. Use <strong>+</strong> to zoom in.</Tip>
              return null
            })()}
            {colourView === 'fan'
              ? <FanDeck paints={fanPaints} currentId={mainId} chooseLabel="See" onChoose={openInspector} />
              : searchResults.length ? <><div className="paint-grid">{searchResults.slice(0, gridLimit).map(p => <Swatch key={p.id} paint={p} selected={p.id === mainId} onOpen={openInspector} onCompare={toggleCompare} onTake={toggleCard} onShade={stepShade} taken={hasCard(book, p.id)} />)}</div>{searchResults.length > gridLimit && <button className="show-more" onClick={() => setGridShown({ key: gridKey, n: gridLimit + PAGE })}>Show more colours ({searchResults.length - gridLimit} more)</button>}</> : <div className="empty-state"><p>No colours match these filters.</p><button onClick={() => { setQuery(''); setFamily('all'); setBrands(BRANDS.map(b => b.id)) }}>Clear filters</button></div>}
          </section>
        )}

        {route === 'room' && (() => {
          const q = ROOM_QUESTIONS[roomQuestion]
          const last = roomQuestion === ROOM_QUESTIONS.length - 1
          const answers = {
            type: roomType || 'Not chosen',
            light: orientation ? ORIENTATIONS[orientation][0] : lightUnsure ? 'Not sure' : 'Not chosen',
            keeping: hasKeeping === 'yes' ? `${kept.length} item${kept.length === 1 ? '' : 's'}` : hasKeeping === 'no' ? 'Nothing' : 'Not chosen',
          }
          // Tapping an answer moves straight on, so any advice about it shows on its summary line.
          const notes = {
            type: roomType === 'Kitchen' ? 'Your scheme will include a section for the cabinets.' : '',
            light: orientation ? ORIENTATIONS[orientation][1] : '',
            keeping: '',
          }
          const headingProps = { ref: questionHeading, tabIndex: -1 }
          return (
            <section className="room-wizard">
              <p className="eyebrow">Step 2</p><h1>Your room</h1>
              <div className="liked-colour">
                {main
                  ? <div className="liked-row"><span className="bezel" style={{ '--swatch': main.hex }} aria-hidden="true" /><div><small>Your colour</small><strong>{main.name}</strong><small>{main.brandName} {main.code}</small></div><button onClick={chooseLikedColour}>Change colour</button></div>
                  : <div className="question-card"><h2>First, choose a colour you like</h2><p className="tip">Everything else in your scheme is chosen to go with it.</p><button className="next-button" onClick={chooseLikedColour}>Choose a colour you like</button></div>}
              </div>
              {main && <>
                <ol className="question-list">
                  {ROOM_QUESTIONS.map((item, i) => i < roomQuestion && <li key={item.key} className="answered">
                    <span><span className="tick" aria-hidden="true">✓</span> {item.short}: <strong>{answers[item.key]}</strong>{notes[item.key] && <small className="answer-note">{notes[item.key]}</small>}</span>
                    <button onClick={() => goToQuestion(i)} aria-label={`Change ${item.short.toLowerCase()}`}>Change</button>
                  </li>)}
                </ol>
                <section className="question-card" aria-labelledby="room-question">
                  <p className="question-count">Question {roomQuestion + 1} of {ROOM_QUESTIONS.length}</p>
                  <div className="question-progress" aria-hidden="true">{ROOM_QUESTIONS.map((item, i) => <i key={item.key} className={i <= roomQuestion ? 'on' : ''} />)}</div>
                  {q.key === 'type' && <>
                    <h2 id="room-question" {...headingProps}>Which room is it?</h2>
                    <div className="room-types" role="group" aria-label="Room type">{ROOM_TYPES.map(t => <button key={t} aria-pressed={roomType === t} className={roomType === t ? 'active' : ''} onClick={() => { setRoomType(t); goToQuestion(roomQuestion + 1) }}>{t}</button>)}</div>
                  </>}
                  {q.key === 'light' && <>
                    <h2 id="room-question" {...headingProps}>Which way does the main window face?</h2>
                    <p className="tip">Daylight changes how paint looks, so the scheme adjusts to suit it.</p>
                    <Compass value={orientation} onChange={v => { setOrientation(v || orientation); setLightUnsure(false); goToQuestion(roomQuestion + 1) }} />
                    <button className={`not-sure${lightUnsure && !orientation ? ' active' : ''}`} aria-pressed={lightUnsure && !orientation} onClick={() => { setOrientation(''); setLightUnsure(true); goToQuestion(roomQuestion + 1) }}>Not sure</button>
                  </>}
                  {q.key === 'keeping' && <>
                    <h2 id="room-question" {...headingProps}>Are you keeping anything in the room that the colours should suit?</h2>
                    <p className="tip">For example a floor, sofa or window frames.</p>
                    <div className="yes-no" role="group" aria-labelledby="room-question">
                      <button aria-pressed={hasKeeping === 'yes'} className={hasKeeping === 'yes' ? 'active' : ''} onClick={() => setHasKeeping('yes')}>Yes</button>
                      <button aria-pressed={hasKeeping === 'no'} className={hasKeeping === 'no' ? 'active' : ''} onClick={() => setHasKeeping('no')}>No</button>
                    </div>
                    {hasKeeping === 'yes' && <section className="keeping-panel" aria-labelledby="keeping-heading">
                      <h3 id="keeping-heading">Things you're keeping</h3>
                      <p>Add each item, then pick its closest colour.</p>
                      <div className="keeping-list">{kept.map((item, i) => <div key={i}><span><i className="kept-chip bezel" style={{ '--swatch': item.hex }} />{item.name}{item.matchName && <small> · {item.matchName}</small>}</span><button onClick={() => setKept(old => old.filter((_, j) => j !== i))} aria-label={`Remove ${item.name}`}>Remove</button></div>)}{!kept.length && <p className="empty-small">Nothing kept yet.</p>}</div>
                      <div className="keeping-actions" aria-label="Add something you're keeping">{KEEPING_KINDS.map(k => <button key={k.kind} onClick={() => startKeeping(k)}>Add {k.label.toLowerCase()}</button>)}</div>
                    </section>}
                  </>}
                  <div className="question-nav">
                    {roomQuestion > 0
                      ? <button className="back-step" onClick={() => goToQuestion(roomQuestion - 1)}><span aria-hidden="true">← </span>Back</button>
                      : <button className="back-step" onClick={() => navigate('colour')}><span aria-hidden="true">← </span>Back to colours</button>}
                    {last
                      ? <button className="next-button" onClick={() => navigate('scheme')}>See my scheme <span aria-hidden="true">→</span></button>
                      : <button className="next-button" onClick={() => goToQuestion(roomQuestion + 1)}>Next: {ROOM_QUESTIONS[roomQuestion + 1].short.toLowerCase()} <span aria-hidden="true">→</span></button>}
                  </div>
                </section>
              </>}
            </section>
          )
        })()}

        {route === 'scheme' && (
          <section className="scheme-page">
            {!example && <button className="back-button" onClick={() => navigate('room')}><span aria-hidden="true">← </span>Back to your room</button>}
            <p className="eyebrow">Step 3</p><h1>{example ? 'Example room scheme' : 'Your scheme'}</h1>
            {example && <div className="example-controls">
              <button className="another-example" onClick={anotherExample}>Get another example</button>
              <div className="brand-mode" role="group" aria-label="Example brands">
                <button aria-pressed={exampleSameBrand} className={exampleSameBrand ? 'active' : ''} onClick={() => setExampleSameBrand(true)}>Same brand</button>
                <button aria-pressed={!exampleSameBrand} className={!exampleSameBrand ? 'active' : ''} onClick={() => setExampleSameBrand(false)}>Mix brands</button>
              </div>
            </div>}
            {!scheme && <p>Choose a paint first. <button onClick={() => navigate('colour')}>Choose a colour</button></p>}
            {scheme && (() => {
              // What Rework did, in plain words: which colour-wheel method, which colours it changed, and how.
              const methodIndex = RELATIONSHIPS.findIndex(r => r.name === scheme.method)
              const method = RELATIONSHIPS[methodIndex]
              const changedRoles = visibleRoles.filter(r => r.key !== 'main' && !scheme.why[r.key]?.locked && scheme.why[r.key]?.method !== 'Keeping list' && scheme.why[r.key]?.method !== 'Typical choice')
              const lockedRoles = visibleRoles.filter(r => scheme.why[r.key]?.locked)
              const reworkBar = <div className="rework-bar rework-top">
                <button className="rework" onClick={rework}><span aria-hidden="true">↻ </span>{scheme.reworked ? `Try the next method (${(methodIndex + 1) % RELATIONSHIPS.length + 1} of ${RELATIONSHIPS.length})` : 'Rework unlocked colours'}</button>
                {scheme.reworked && <button onClick={undoRework}>Undo rework</button>}
                {scheme.reworked && method
                  ? <div className="rework-note" role="note">
                    <p><strong>Method {methodIndex + 1} of {RELATIONSHIPS.length}: {method.name}.</strong> {method.note} Built from {scheme.main.name}{scheme.anchors.length ? `, blended towards ${scheme.anchors.map(a => a.matchName ? `${a.name} (${a.matchName})` : a.name).join(', ')}` : ''}.</p>
                    {changedRoles.length > 0 && <ul className="rework-roles">{changedRoles.map(r => <li key={r.key}><strong>{r.bar}:</strong> {scheme[r.key].name}. {reworkHow(r.key, method, scheme.main.name) || (scheme.why[r.key]?.reason || '').replace(`${method.name}: ${method.note} `, '').replace(/ [A-Z][a-z-]*-facing: .*$/, '')}</li>)}</ul>}
                    {orientation && <p className="rework-light"><strong>{ORIENTATIONS[orientation][0]}-facing room:</strong> {LIGHT[orientation].note.split('. ').slice(-1)[0]}</p>}
                    <p className="rework-locked">{lockedRoles.length ? `Locked, so unchanged: ${lockedRoles.map(r => r.bar).join(', ')}.` : 'Nothing is locked, so every colour except your main walls can change.'}</p>
                  </div>
                  : <p className="rework-hint">Each press tries the next colour-wheel method on your <strong>unlocked</strong> colours: {RELATIONSHIPS.map(r => r.name).join(' → ')}. Locked colours never change.</p>}
              </div>
              return <>
              <div className="scheme-top">
                <Compass value={orientation} onChange={setOrientation} />
                <div className="scheme-light">
                  <h2>Light in the room</h2>
                  {orientation
                    ? <p role="note" className="light-note"><strong>{ORIENTATIONS[orientation][0]}-facing.</strong> {LIGHT[orientation].note}</p>
                    : <p className="light-note">Click the compass to say which way the main window faces. Unlocked colours adjust to suit the light.</p>}
                  {roomType && <p className="room-type-note"><strong>Room:</strong> {roomType}</p>}
                </div>
              </div>
              {(() => {
                const t = firstTip(['swap', 'lock', 'rework'])
                if (t === 'swap') return <Tip onDone={() => doneTip('swap')}>tap a colour to swap it for another paint.</Tip>
                if (t === 'lock') return <Tip arrow="right" onDone={() => doneTip('lock')}>tap the <strong>padlock</strong> on a colour to lock it, so it stays put. Tap it again to unlock. Locked padlocks are red.</Tip>
                if (t === 'rework') return <Tip onDone={() => doneTip('rework')}><strong>Rework unlocked colours</strong> finds new suggestions for every unlocked colour. Locked colours stay as they are.</Tip>
                return null
              })()}
              {reworkBar}
              <div className="scheme-bar" aria-label="60-30-10 scheme">
                {visibleRoles.map(r => {
                  const paint = scheme[r.key], why = scheme.why[r.key] || {}
                  return <div key={r.key} data-role={r.key} data-brand={paint.brand || ''} className={`scheme-tile swappable${dragging === r.key ? ' dragging' : ''}${changed[r.key] ? ' just-dropped' : ''}`} style={{ background: paint.hex }}>
                    {changed[r.key] && <i className="card-leave" key={changed[r.key]} style={{ background: changed[r.key] }} aria-hidden="true" />}
                    <button className="tile-main" onClick={() => swapRole(r.key, r.bar)} aria-label={`${r.bar}: ${paint.name}${paint.brandName ? ` by ${paint.brandName}` : ''}. Swap colour`}>
                      <em className="swap-label">Swap colour</em><span>{r.bar}</span><strong title={paint.name}>{paint.name}</strong>{paint.brandName && <small className="tile-brand">{paint.brandName}</small>}
                    </button>
                    {paint.id && <div className="tile-shades" role="group" aria-label={`Shades for ${r.bar.toLowerCase()}`}>
                      <button type="button" onClick={() => stepRoleShade(r.key, -1)} aria-label={`Shade darker for ${r.bar.toLowerCase()}`} title="Shade darker">−</button>
                      <button type="button" onClick={() => stepRoleShade(r.key, 1)} aria-label={`Shade lighter for ${r.bar.toLowerCase()}`} title="Shade lighter">+</button>
                    </div>}
                    {paint.id && <button className="tile-preview" onClick={() => openInspector(paint)} aria-label={`Preview ${paint.name}`} title="See this colour's details">Preview</button>}
                    <div className="tile-tools">
                      <button className="drag-handle" aria-label={`Move ${r.bar.toLowerCase()}`} title="Drag to move, or use the arrow keys"
                        onPointerDown={e => { e.preventDefault(); setDragging(r.key) }}
                        onKeyDown={e => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (d) { e.preventDefault(); moveRole(r.key, d) } }}><DragIcon /></button>
                      <InfoTip id={`why-${r.key}`} label={`how ${r.bar.toLowerCase()} was chosen`} symbol="?">{why.method ? <><strong>{why.method}.</strong> {why.reason}</> : 'Chosen to suit your main colour.'}{expert && paint.delta > 0 ? ` (${paint.delta.toFixed(1)} ΔE00 from its target)` : ''}</InfoTip>
                      <button className={`lock${why.locked ? ' locked' : ''}`} onClick={() => toggleLock(r.key)} aria-pressed={!!why.locked}
                        aria-label={`${why.locked ? 'Unlock' : 'Lock'} ${r.bar.toLowerCase()}`}
                        title={why.locked ? 'Locked: reworks leave this colour alone. Tap to unlock.' : 'Unlocked: reworks may change this colour. Tap to lock.'}><LockIcon locked={!!why.locked} /></button>
                    </div>
                    {r.key !== 'main' && (r.optional || !why.locked) && <button className="bin" onClick={() => removeRole(r.key)} aria-label={`Remove ${r.bar.toLowerCase()}`} title={`Remove ${r.bar.toLowerCase()}`}><BinIcon /></button>}
                  </div>
                })}
              </div>
              {removedRoles.length > 0 && <p className="removed-roles">Removed: {SCHEME_ROLES.filter(r => removedRoles.includes(r.key)).map(r => <button key={r.key} onClick={() => restoreRole(r.key)}>Add {r.bar.toLowerCase()} back</button>)}</p>}
              <p className="tip">This is a 60-30-10 proportion guide. It is a convention, not an empirical rule.</p>
              {isMobile && <RoomPreview prompt={roomPreviewPrompt({
                roles: visibleRoles.map(r => ({ key: r.key, paint: scheme[r.key], kept: scheme.why[r.key]?.method === 'Keeping list' })),
                roomType, orientation,
              })} />}
              <div className="scheme-actions"><button className="whatsapp-share" onClick={() => shareSchemeToWhatsApp({
                title: example ? 'Example paint scheme' : 'My paint scheme',
                subtitle: `Built around ${scheme.main.name} (${scheme.main.brandName})`,
                rows: visibleRoles.map(r => ({ role: r.bar, name: scheme[r.key].name, detail: [scheme[r.key].brandName, scheme[r.key].code].filter(Boolean).join(' '), hex: scheme[r.key].hex })),
              })}>Share on WhatsApp</button><button className="primary" onClick={() => { setShowExplore(true); navigate('explore') }}>Explore More Colours</button>{activeScheme
                ? <><button onClick={updateSavedScheme}>Update saved scheme</button><button onClick={saveNewScheme}>Save as new</button></>
                : <button onClick={saveNewScheme}>Save scheme</button>}<button onClick={() => window.print()}>Print / Save as PDF</button></div>
              {createPortal(<div className="print-sheet" aria-hidden="true">
                <header><h1>{example ? 'Example paint scheme' : 'My paint scheme'}</h1>
                  <p>{[roomType, orientation ? `${ORIENTATIONS[orientation][0]}-facing` : '', `built around ${scheme.main.name} (${scheme.main.brandName})`].filter(Boolean).join(' · ')}</p></header>
                <ol>{visibleRoles.map(r => { const p = scheme[r.key]; return <li key={r.key}>
                  <i style={{ background: p.hex }} /><span><small>{r.bar}</small><strong>{p.name}</strong><em>{[p.brandName, p.code].filter(Boolean).join(' ') || 'Keeping'}</em></span></li> })}</ol>
                <p className="print-foot">{SITE_URL} · Screen and printed colours are indicative. Check real paint samples in the room before painting.</p>
              </div>, document.body)}
            </> })()}
          </section>
        )}

        {route === 'explore' && main && (
          <section>
            <button className="back-button" onClick={() => navigate('scheme')}><span aria-hidden="true">← </span>Back to {example ? 'example scheme' : 'your scheme'}</button>
            <p className="eyebrow">Step 4</p><h1>Explore more colours</h1>
            <h2>Colour wheel</h2>
            <div className="relationship-grid">{relatedColours(brandsWithNames.filter(p => effectiveBrands.includes(p.brand)), main).map(rel =>
              <section className="theory-section" key={rel.name}><div className="theory-head"><h3>{rel.name}</h3><InfoTip id={`tip-${rel.name.toLowerCase()}`} label={rel.name}>{rel.detail}</InfoTip></div><p>{rel.note}</p><div className="strip">{rel.paints.map(p => <Swatch key={p.id} paint={p} size="small" onOpen={openInspector} onCompare={toggleCompare} onTake={toggleCard} onShade={stepShade} taken={hasCard(book, p.id)} />)}</div></section>
            )}</div>
          </section>
        )}

        {route === 'wall' && (
          <section><p className="eyebrow">Browse</p><h1>Paint-shop colour wall</h1><p>Each paint appears once. The wall respects the selected brands.</p><div className="wall-controls"><button onClick={() => setSort('light')}>Light to dark</button><button onClick={() => navigate('colour')}>Back to search</button></div><div className="paint-wall">{searchResults.map(p => <button key={p.id} className="wall-swatch" title={`${p.name} — ${p.brandName}`} style={{ background: p.hex }} onClick={() => openInspector(p)}><span>{p.name}</span></button>)}</div></section>
        )}


        {route === 'about' && (
          <section className="longform"><p className="eyebrow">Learn</p><h1>About</h1><h2>What a colour is</h2><p>Hue describes position around a colour wheel. Lightness describes how pale or dark a colour appears. Chroma describes how strong or muted it is. CIELAB expresses these ideas numerically for comparison.</p><h2>Light in a room</h2><p>North-facing windows receive more diffuse cool light. South-facing windows receive longer direct sun. East and west rooms change noticeably through the day.</p><h2>Limits of this tool</h2><p>Painted colours vary with pigment, sheen, substrate and the light in the room. Hex values, camera pixels and on-screen matches are indicators only. Compare physical samples side by side.</p><p><a href="https://en.wikipedia.org/wiki/CIELAB_color_space" target="_blank" rel="noreferrer">Read about CIELAB</a></p><h2>About this site</h2><p>This is a free, non-commercial website. It was built to test what AI software development tools can do. It isn't linked to, or paid by, any paint brand.</p><p>Questions or feedback? Email <a href="mailto:edgwatson1@gmail.com">edgwatson1@gmail.com</a>.</p></section>
        )}

        {route === 'settings' && (
          <section><p className="eyebrow">Settings</p><h1>Settings</h1><label className="setting"><input type="checkbox" checked={expert} onChange={() => setExpert(v => !v)} /> Expert mode</label><fieldset className="surround"><legend>Swatch surround</legend>{['White', 'Mid-grey', 'Dark'].map(s => <label key={s}><input type="radio" name="surround" /> {s}</label>)}</fieldset>
            <fieldset className="my-brands"><legend>Your brands</legend>
              <p>Only the brands you tick appear anywhere: search, the fan deck, schemes and suggestions. Untick any you don't want to see.</p>
              <div className="brand-chips">{BRANDS.map(b => { const on = shopIds.includes(b.id); return <label key={b.id} className={on ? 'checked' : ''}>
                <input type="checkbox" checked={on} disabled={on && shopIds.length === 1}
                  onChange={() => { const next = on ? shopIds.filter(id => id !== b.id) : [...shopIds, b.id]; setMyBrands(BRANDS.map(x => x.id).filter(id => next.includes(id))); if (!on) setBrands(old => old.includes(b.id) ? old : [...old, b.id]) }} />{b.name}</label> })}</div>
              {shopIds.length < BRANDS.length && <button onClick={() => setMyBrands(BRANDS.map(b => b.id))}>Show all brands</button>}
            </fieldset>
            <section className="reset-data" aria-labelledby="reset-heading"><h2 id="reset-heading">Reset all data</h2>
              <p>Clear everything this site has saved in this browser and start again.</p>
              {!confirmReset
                ? <button className="danger" onClick={() => setConfirmReset(true)}>Reset all data</button>
                : <div className="reset-warning" role="alert"><p><strong>Warning: all your saved colours will be lost.</strong> This deletes every card and scheme in your swatch book, your chosen colour and your room answers. It can't be undone.</p>
                  <div className="reset-actions"><button className="danger" onClick={resetAllData}>Yes, delete everything</button><button onClick={() => setConfirmReset(false)}>Cancel</button></div></div>}
            </section>
          </section>
        )}

        {route === 'saved' && (
          <section className="my-paint">
            <p className="eyebrow">Saved in this browser</p><h1>Swatch book</h1>
            <div className="paint-tabs" role="tablist" aria-label="Swatch book">
              {[['cards', 'Cards', book.cards.filter(c => paintsById.has(c.id)).length], ['schemes', 'Schemes', savedSchemes.length]].map(([key, label, n]) =>
                <button key={key} role="tab" id={`tab-${key}`} aria-controls={`panel-${key}`} aria-selected={paintTab === key} tabIndex={paintTab === key ? 0 : -1}
                  onClick={() => setPaintTab(key)} onKeyDown={e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const next = key === 'cards' ? 'schemes' : 'cards'; setPaintTab(next); document.getElementById(`tab-${next}`)?.focus() } }}>
                  {label} <span className="tab-count">{n}</span></button>)}
            </div>
            {paintTab === 'schemes' && <div role="tabpanel" id="panel-schemes" aria-labelledby="tab-schemes">
              <Schemes schemes={savedSchemes} setSchemes={setSavedSchemes} activeId={activeScheme ? activeSchemeId : ''} notify={notify} onOpen={openSavedScheme} onBuild={() => navigate(main ? 'scheme' : 'colour')} />
            </div>}
            {paintTab === 'cards' && <div role="tabpanel" id="panel-cards" aria-labelledby="tab-cards">
              <SwatchBook book={book} setBook={setBook} paintsById={paintsById} compare={compare} notify={notify}
                onOpen={openInspector} onFullScreen={setFullScreen} onStartScheme={choosePaint} onCompare={toggleCompare}
                onLayOut={layOutScheme} onShade={stepShade} onBrowse={() => navigate('colour')}
                tip={firstTip(['layout']) && <Tip onDone={() => doneTip('layout')}>choose <strong>Lay out a scheme</strong> to turn 2 to 5 of your cards into a room scheme. Drag cards to reorder them; on a phone, press and hold first.</Tip>} />
            </div>}
          </section>
        )}

        {route === 'explore' && !main && (
          <section><h1>Choose a colour first</h1><p>Explore More Colours opens from a complete scheme.</p><button onClick={() => navigate('colour')}>Choose a colour</button></section>
        )}

        {!['colour', 'room', 'scheme', 'explore', 'wall', 'about', 'settings', 'saved'].includes(route) && (
          <section><h1>Page not found</h1><p>The address does not match a page in this app.</p><button onClick={() => navigate('colour')}>Find a colour</button></section>
        )}
      </main>

      {compare.length > 0 && <aside className="compare-tray"><div><strong>Compare tray</strong><span>{compare.length} of 4</span></div><div className="tray-paints">{compare.map(id => { const p = brandsWithNames.find(x => x.id === id); return p ? <button key={id} style={{ background: p.hex }} onClick={() => openInspector(p)}>{p.name}<small>{p.brandName}</small></button> : null })}</div>{compare.length > 0 && <button onClick={() => setCompare([])}>Clear</button>}</aside>}

      {route === 'colour' && scrolledFar && !inspector && <button className="back-to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><span aria-hidden="true">↑</span> Back to top</button>}
      {inspector && <aside className="inspector" ref={inspectorRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Colour inspector"><button className="close" onClick={() => setInspector(null)}>Close</button><h2>{inspector.name}</h2><p>{inspector.brandName || inspector.brand} {inspector.code}</p><div className="inspector-swatch" style={{ background: inspector.hex }}><button onClick={() => setFullScreen(inspector)}>Show full screen</button></div><div className="shade-steps inspector-shades" role="group" aria-label="Shades"><button type="button" onClick={() => stepShade(inspector, -1)}><b aria-hidden="true">−</b> Shade darker</button><button type="button" onClick={() => stepShade(inspector, 1)}><b aria-hidden="true">+</b> Shade lighter</button></div><dl><div><dt>Family</dt><dd>{inspector.family}</dd></div><div><dt>Undertone</dt><dd>{inspector.undertone?.family.replaceAll('-', ' ')}</dd></div><div><dt>Light level</dt><dd>{inspector.lab[0] >= 70 ? 'Light' : inspector.lab[0] >= 40 ? 'Mid' : 'Dark'}, L* {inspector.lab[0].toFixed(0)}</dd></div></dl><div className="inspector-actions"><button onClick={() => choosePaint(inspector)}>Use in scheme</button><button className="take-card" aria-pressed={hasCard(book, inspector.id)} onClick={e => toggleCard(inspector, e.currentTarget.closest('.inspector')?.querySelector('.inspector-swatch'))}>{hasCard(book, inspector.id) ? 'Put back' : 'Take a card'}</button><button onClick={() => setInspector({ ...inspector, similar: { same: nearest(brandsWithNames.filter(p => p.brand === inspector.brand && p.id !== inspector.id), inspector.lab, 4), other: nearest(brandsWithNames.filter(p => p.brand !== inspector.brand), inspector.lab, 4) } })}>Find similar</button><button onClick={() => navigator.clipboard?.writeText(`${inspector.name} (${inspector.brandName || inspector.brand}, ${inspector.code})`)}>Copy name</button></div>{inspector.similar && <div className="similar"><h3>Find similar</h3>{[['same', `From ${inspector.brandName || inspector.brand}`], ['other', 'From other brands']].map(([k, title]) => <section key={k} className="similar-group" aria-label={title}><h4>{title}</h4>{inspector.similar[k].length ? inspector.similar[k].map(p => <button key={p.id} onClick={() => openInspector(p)}><i className="bezel" style={{ '--swatch': p.hex }} />{p.name}<small>{p.brandName} · {labelDelta(p.delta)}</small></button>) : <p className="empty-small">No other colours.</p>}</section>)}</div>}<p className="screen-note">Similar on screen. Paints differ in pigment, depth and finish. Compare physical samples side by side.</p></aside>}

      {picker && <ColourPicker title={picker.title} paints={shopPaints} extra={picker.extra} excludeIds={picker.excludeIds} currentId={picker.currentId} onPick={picker.onPick} onClose={() => setPicker(null)} view={colourView} setView={setColourView} />}
      {fullScreen && <div className="fullscreen" style={{ background: fullScreen.hex }} onClick={() => setFullScreen(null)}><button>{fullScreen.name} — {fullScreen.brandName || fullScreen.brand}</button></div>}
      <div className="toast-region" role="status">{toast && <div className="toast" key={toast.at}><span>{toast.message}</span>
        {toast.undo && <button onClick={() => { toast.undo(); setToast(null) }}>Undo</button>}
        {toast.action && <button onClick={() => { toast.action.run(); setToast(null) }}>{toast.action.label}</button>}
        <button className="toast-close" onClick={() => setToast(null)} aria-label="Dismiss">×</button></div>}</div>

      {main && ['scheme', 'explore', 'wall'].includes(route) && <div className="thumb-bar"><button onClick={() => { if (route === 'scheme') { setShowExplore(true); navigate('explore') } else navigate('colour') }}>{route === 'scheme' ? 'Explore More Colours' : 'Choose this colour'}</button></div>}

      <footer><button onClick={() => navigate('about')}>About</button><span>Data notice: screen colours are indicative. This website was developed using AI software development tools.</span><span>Version 1.8</span></footer>
    </div>
  )
}

export default App

