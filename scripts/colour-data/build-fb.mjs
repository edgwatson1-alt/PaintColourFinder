// Cross-reference Farrow & Ball from three saved sources.
// Usage: node build-fb.mjs <official-slugs.txt> <allpaintcolours-listing.html> <e-paint-chart.html> <engine.js URL> <out.json>
import { readFileSync, writeFileSync } from 'node:fs'
const [slugsPath, apcPath, epPath, engineUrl, outPath] = process.argv.slice(2)
const { deltaE00, hexToLab } = await import(engineUrl)
const slugify = s => s.toLowerCase().replace(/&amp;|&/g, 'and').replace(/[’'.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const decode = s => s.replace(/&amp;/g, '&').replace(/&#039;|&#39;|&rsquo;/g, "'").replace(/&eacute;/g, 'é').trim()

const official = new Set(readFileSync(slugsPath, 'utf8').split('\n').map(s => s.trim()).filter(Boolean))

// allpaintcolours: bands of cards
const apcHtml = readFileSync(apcPath, 'utf8')
const apc = new Map()
const bandRe = /id="band-([a-z-]+)"([\s\S]*?)(?=id="band-|<\/main>|$)/g
for (const [, band, body] of apcHtml.matchAll(bandRe)) {
  for (const [, slug, hex, name] of body.matchAll(/href="\/farrow-and-ball\/([^"/]+)\/?" class="colour-card">\s*<div class="swatch" style="background-color: (#[0-9A-Fa-f]{6})"><\/div>\s*<div class="info">\s*<span class="colour-name">([^<]+)<\/span>/g)) {
    if (!apc.has(slug)) apc.set(slug, { slug, hex: hex.toUpperCase(), name: decode(name), band })
  }
}
// e-paint: number, name, rgb
const epHtml = readFileSync(epPath, 'utf8')
const ep = new Map()
const ALIAS = { "caggiage-green": "carriage-green", "day-room-yellow": "dayroom-yellow", "pavillion-blue": "pavilion-blue", "stoney-ground": "stony-ground", "taylor-tack": "tailor-tack", "terre-degypte": "terre-d-egypte" }
for (const chunk of epHtml.split("<a title=\"More information about").slice(1)) {
  const ref = chunk.match(/cRef=No\.\+([A-Z]*\d+)&cDescription=([^"]+)"/), rgb = chunk.slice(0, 600).match(/background-color: ?rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/)
  if (!ref || !rgb) continue
  const name = decode(decodeURIComponent(ref[2].replace(/\+/g, " ")))
  const hex = "#" + rgb.slice(1, 4).map(v => Number(v).toString(16).padStart(2, "0")).join("").toUpperCase()
  const key = ALIAS[slugify(name)] || slugify(name)
  if (!ep.has(key)) ep.set(key, { number: ref[1], name, hex })
}

const all = new Set([...official, ...apc.keys(), ...ep.keys()])
const rows = [], report = { officialOnly: [], apcOnly: [], epaintOnly: [], noHex: [], hexDisagree: [], noNumber: [] }
for (const slug of [...all].sort()) {
  const o = official.has(slug), a = apc.get(slug), e = ep.get(slug)
  if (!o) { (a ? report.apcOnly : report.epaintOnly).push(slug + (a && e ? ' (apc+epaint)' : '')); continue }
  if (!a && !e) { report.noHex.push(slug); continue }
  const dE = a && e ? Math.round(deltaE00(hexToLab(a.hex), hexToLab(e.hex)) * 10) / 10 : null
  if (dE != null && dE > 5) report.hexDisagree.push(`${slug}: apc ${a.hex} vs e-paint ${e.hex} (dE ${dE})`)
  if (!e) report.noNumber.push(slug)
  rows.push({ slug, name: a?.name || e.name, epName: e?.name ?? null, number: e?.number ?? null, apcHex: a?.hex ?? null, epHex: e?.hex ?? null, band: a?.band ?? null, dE, sources: [o && 'official', a && 'apc', e && 'epaint'].filter(Boolean) })
}
const counts = { official: official.size, apc: apc.size, epaint: ep.size, rows: rows.length, inAllThree: rows.filter(r => r.sources.length === 3).length }
writeFileSync(outPath, JSON.stringify({ counts, report, rows }, null, 2))
console.log(JSON.stringify(counts))
for (const [k, v] of Object.entries(report)) console.log(`${k} (${v.length}):`, v.slice(0, 40).join(' | '))
