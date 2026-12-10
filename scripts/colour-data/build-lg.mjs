// Usage: node build-lg.mjs <dir with card-*.html> <apc-lg.html> <ep-lg.html> <engine.js URL> <out.js> [crossref.json]
// Builds src/data/brands/little-greene.js from three saved sources. See README.md.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const [cardDir, apcPath, epPath, engineUrl, outPath, crossPath] = process.argv.slice(2)
const { hexToLab, labToLch, deltaE00 } = await import(engineUrl)

const dec = s => s.replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"')
const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
const norm = s => plain(dec(s)).toLowerCase().replace(/[’']/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim()
const hexOf = rgb => '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase()

// 1. Brewers colour cards (mirror of Little Greene's own cards): name, number and hex in Livewire JSON.
const brewers = new Map()
for (const f of readdirSync(cardDir).filter(f => /^card-.*\.html$/.test(f))) {
  const card = f.replace(/^card-|(-p\d+)?\.html$/g, '')
  const html = dec(readFileSync(join(cardDir, f), 'utf8'))
  for (const m of html.matchAll(/\{"id":\d+,"brand_id":103,"name":"([^"]+)","url":"([^"]+)","hex":"([0-9A-Fa-f]{6})"/g)) {
    const named = m[1].match(/^(.*?)\s+(\d+)$/)
    if (!named) continue // unnumbered entries appear on no other source and are not Little Greene numbering
    brewers.set(named[2], { name: named[1].trim(), num: named[2], hex: '#' + m[3].toUpperCase(), card })
  }
}
// 2. allpaintcolours.co.uk: name and hex.
const apc = new Map([...readFileSync(apcPath, 'utf8').matchAll(/class="colour-card">\s*<div class="swatch" style="background-color: (#[0-9A-Fa-f]{6})"><\/div>\s*<div class="info">\s*<span class="colour-name">([^<]+)</g)]
  .map(m => [norm(m[2]), { name: dec(m[2]).trim(), hex: m[1].toUpperCase() }]))
// 3. e-paint.co.uk: number, name and an independently measured RGB.
const ep = new Map([...readFileSync(epPath, 'utf8').matchAll(/style="background-color: rgb\((\d+),(\d+),(\d+)\)" name="LG (\d+)"[^>]*content="LG \d+ - ([^"]+)"/g)]
  .map(m => [m[4], { name: dec(m[5]).trim(), hex: hexOf([+m[1], +m[2], +m[3]]) }]))

const undertone = (L, a, b, C, h) => {
  if (C < 8) return L > 88 && b > 2 ? 'warm white' : b > 3 ? 'warm stone' : a < -1.5 ? 'green grey' : b < -1 ? 'cool grey' : 'true neutral'
  if (h < 50 || h >= 300) return 'warm red'
  if (h < 110) return 'warm yellow'
  if (h < 180) return 'green grey'
  return 'cool blue'
}
// Little Greene has many soft creams and stones; below chroma 14 they read as neutrals, not yellows.
const family = (L, C, h) => C < 14 ? (L > 88 ? 'white' : L < 25 ? 'dark' : 'neutral') : L < 22 && C < 15 ? 'dark' : h < 50 || h >= 330 ? 'red' : h < 110 ? 'yellow' : h < 180 ? 'green' : h < 300 ? 'blue' : 'pink'

const rows = [], cross = [], flags = []
for (const b of [...brewers.values()].sort((x, y) => x.name.localeCompare(y.name))) {
  const a = apc.get(norm(b.name)), e = ep.get(b.num)
  const epAgrees = e && norm(e.name) === norm(b.name)
  // Brewers drops accents (Cordoba, Brulee): take them from a source with the same letters.
  let name = [a?.name, e && epAgrees ? e.name.replace(/(^|\s)\S/g, c => c.toUpperCase()) : null].find(n => n && plain(n) !== n && norm(n) === norm(b.name)) || b.name
  name = name.replace(/(?<! -) (Pale|Mid|Dark|Deep|Faint)$/, ' - $1').replace(/\|/g, '/')
  // Where allpaintcolours and Brewers disagree, e-paint's independent reading picks the closer one.
  const split = a && deltaE00(hexToLab(a.hex), hexToLab(b.hex)) > 5
  const hex = split && e ? [a.hex, b.hex].sort((x, y) => deltaE00(hexToLab(x), hexToLab(e.hex)) - deltaE00(hexToLab(y), hexToLab(e.hex)))[0] : a?.hex || b.hex
  const lab = hexToLab(hex), [L, C, h] = labToLch(lab)
  const sources = ['brewers', a && 'allpaintcolours', e && 'e-paint'].filter(Boolean)
  if (split) flags.push(`${name}: allpaintcolours ${a.hex} vs Brewers ${b.hex}; e-paint ${e?.hex} -> ${hex}`)
  if (e && !epAgrees) flags.push(`No. ${b.num}: Brewers "${b.name}", e-paint "${e.name}"`)
  cross.push({ num: b.num, name, hex, card: b.card, sources, apcHex: a?.hex, brewersHex: b.hex, epHex: e?.hex, epName: e?.name })
  rows.push(`little-greene|${name}|${b.num}|${hex}|${family(L, C, h)}|${undertone(L, lab[1], lab[2], C, h)}`)
}
const matched = new Set([...brewers.values()].map(b => norm(b.name)))
for (const [k, a] of apc) if (!matched.has(k)) flags.push(`only on allpaintcolours: ${a.name}`)

const single = cross.filter(c => c.sources.length === 1)
const header = `// Little Greene: Colours of England, Colour Scales, Archive and 2026 colours, ${rows.length} colours.
// Names, numbers and card: Brewers' mirror of the Little Greene colour cards (littlegreene.com blocks automated requests).
// Cross-checked against allpaintcolours.co.uk (name and hex) and e-paint.co.uk (number and name).
// ${rows.length - single.length} colours appear on two or three sources; ${single.length} Archive colours appear only on the Brewers card.
// Hex: allpaintcolours.co.uk, else Brewers; they match except for 3 colours, settled by e-paint's reading.
// Retrieved ${new Date().toISOString().slice(0, 10)}. Regenerate with scripts/colour-data (see README) rather than hand-edit.
`
writeFileSync(outPath, `${header}export const LITTLE_GREENE_ROWS = \`\n${rows.join('\n')}\n\`\n`)
if (crossPath) writeFileSync(crossPath, JSON.stringify(cross, null, 1))
const fams = {}; rows.forEach(l => { const f = l.split('|')[4]; fams[f] = (fams[f] || 0) + 1 })
console.log('rows', rows.length, 'single-source', single.length, 'families', JSON.stringify(fams))
console.log(flags.join('\n'))
