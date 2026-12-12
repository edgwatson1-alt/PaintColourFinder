// Builds a brand file from a saved allpaintcolours.co.uk listing, cross-checked against an
// optional second snapshot ("Name|#HEX" per line, e.g. from extract-interioramore.mjs).
// Usage: node build-apc-brand.mjs <brand id> <apc slug> <listing.html> <engine.js URL> <out.js> <EXPORT_NAME> "<Brand name>" [second.txt "<source name>"]
// Names come from allpaintcolours. The second source can't add names; it supplies numbers
// ("No.12"), punctuation, and a second hex value (disagreements over dE00 5 are reported).
import { readFileSync, writeFileSync } from 'node:fs'
const [id, apcSlug, listingPath, engineUrl, outPath, exportName, brandName, secondPath, secondName] = process.argv.slice(2)
const { deltaE00, hexToLab, labToLch } = await import(engineUrl)

const decode = s => s.replace(/&amp;/g, '&').replace(/&#0?39;|&#x27;|&rsquo;/g, "'").replace(/&eacute;/g, 'é').replace(/\s+/g, ' ').trim()
const letters = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '')

// allpaintcolours: cards grouped into colour bands; a colour can appear in more than one band.
const html = readFileSync(listingPath, 'utf8')
const apc = new Map()
const bandRe = /id="band-([a-z-]+)"([\s\S]*?)(?=id="band-|<\/main>|$)/g
const cardRe = new RegExp(`href="/${apcSlug}/([^"/]+)/?" class="colour-card">\\s*<div class="swatch" style="background-color: (#[0-9A-Fa-f]{6})"></div>\\s*<div class="info">\\s*<span class="colour-name">([^<]+)</span>`, 'g')
for (const [, band, body] of html.matchAll(bandRe)) {
  for (const [, slug, hex, name] of body.matchAll(cardRe)) {
    if (!apc.has(slug)) apc.set(slug, { name: decode(name), hex: hex.toUpperCase(), band })
  }
}

// Second source: "Name No.12|#HEX".
const second = new Map()
if (secondPath) {
  for (const line of readFileSync(secondPath, 'utf8').split('\n').map(l => l.trim()).filter(Boolean)) {
    const [full, hex] = line.split('|')
    // "Acanthus Leaf No.12" or a collection code such as "Artichoke BH.13".
    const code = full.match(/\s+(?:No\.?\s?([A-Z]*\d+)|([A-Z]{2}\.\d+))$/)
    const number = code ? (code[1] ? `No. ${code[1]}` : code[2]) : null
    const name = code ? full.slice(0, code.index).trim() : full
    second.set(letters(name), { name, number, hex: hex.toUpperCase() })
  }
}

const BAND = { blues: 'blue', teals: 'blue', greens: 'green', yellows: 'yellow', oranges: 'red', reds: 'red', pinks: 'pink', purples: 'pink', 'browns-earths': 'neutral', neutrals: 'neutral', 'warm-creams': 'neutral', whites: 'white', greys: 'neutral', blacks: 'dark' }
const undertone = (L, a, b, C, h) => {
  if (C < 8) return L > 88 && b > 2 ? 'warm white' : b > 3 ? 'warm stone' : a < -1.5 ? 'green grey' : b < -1 ? 'cool grey' : 'true neutral'
  if (h < 50 || h >= 300) return 'warm red'
  if (h < 110) return 'warm yellow'
  if (h < 180) return 'green grey'
  return 'cool blue'
}
const hueFamily = (L, C, h) => C < 8 ? (L > 88 ? 'white' : L < 25 ? 'dark' : 'neutral') : h < 50 || h >= 330 ? 'red' : h < 110 ? 'yellow' : h < 180 ? 'green' : h < 300 ? 'blue' : 'pink'

const PLACEHOLDER = '#F5F5F0'
const out = [], disagree = [], dropped = [], matched = new Set()
for (const r of apc.values()) {
  const s = second.get(letters(r.name))
  if (s) matched.add(letters(r.name))
  // allpaintcolours shows #F5F5F0 for a colour it has no swatch for. Take the second source's
  // hex instead (and the colour family from that hex), or leave the colour out.
  const placeholder = r.hex === PLACEHOLDER
  if (placeholder && !s) { dropped.push(r.name); continue }
  const hex = placeholder ? s.hex : r.hex
  if (s && !placeholder) {
    const dE = deltaE00(hexToLab(r.hex), hexToLab(s.hex))
    if (dE > 5) disagree.push(`${r.name}: allpaintcolours ${r.hex} vs ${secondName} ${s.hex} (dE ${dE.toFixed(1)})`)
  }
  // allpaintcolours drops apostrophes; the second source's spelling wins when the letters match.
  const name = (s && /['’&]/.test(s.name) ? s.name : r.name).replace(/\|/g, '/')
  const lab = hexToLab(hex), [L, C, h] = labToLch(lab)
  let family = (!placeholder && BAND[r.band]) || hueFamily(L, C, h)
  if (family === 'neutral' && C < 8 && L > 88) family = 'white'
  if (L < 22 && C < 15) family = 'dark'
  out.push(`${id}|${name}|${s?.number ?? ''}|${hex}|${family}|${undertone(L, lab[1], lab[2], C, h)}`)
}
out.sort((a, b) => a.split('|')[1].localeCompare(b.split('|')[1]))
const secondOnly = [...second.keys()].filter(k => !matched.has(k)).map(k => second.get(k).name)

const today = new Date().toISOString().slice(0, 10)
const header = [
  `// ${brandName}: ${out.length} colours.`,
  `// Names and hex: allpaintcolours.co.uk/${apcSlug}/.`,
  secondPath
    ? `// Cross-checked against ${secondName} (${matched.size} names in both; numbers from there). Names only on ${secondName} are left out.`
    : '// Single source for now: no second site that allows automated access lists this range.',
  `// Retrieved ${today}. Regenerate with scripts/colour-data/build-apc-brand.mjs (see README) rather than hand-edit.`,
].join('\n')
writeFileSync(outPath, `${header}\nexport const ${exportName} = \`\n${out.join('\n')}\n\`\n`)
console.log(`${id}: ${out.length} rows, ${matched.size} matched, ${out.filter(l => !l.split('|')[2]).length} unnumbered`)
if (disagree.length) console.log(`hex disagreements (${disagree.length}):\n  ${disagree.join('\n  ')}`)
if (dropped.length) console.log(`left out, no swatch anywhere (${dropped.length}): ${dropped.join(' | ')}`)
if (secondOnly.length) console.log(`only on ${secondName} (${secondOnly.length}): ${secondOnly.join(' | ')}`)
