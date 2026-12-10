// Usage: node emit-fb.mjs <fb-crossref.json> <fb-numbers.txt> <engine.js URL> <out.js>
import { readFileSync, writeFileSync } from 'node:fs'
const [crossPath, numbersPath, engineUrl, outPath] = process.argv.slice(2)
const { hexToLab, labToLch } = await import(engineUrl)
const { rows } = JSON.parse(readFileSync(crossPath, 'utf8'))
const official = Object.fromEntries(readFileSync(numbersPath, 'utf8').split('\n').filter(Boolean).map(l => { const [slug, title] = l.split('|'); return [slug, title.match(/No\.\s?([A-Z]*\d+)/)?.[1] || null] }))
const BAND = { blues: 'blue', teals: 'blue', greens: 'green', yellows: 'yellow', oranges: 'red', reds: 'red', pinks: 'pink', 'browns-earths': 'neutral', neutrals: 'neutral', 'warm-creams': 'neutral' }
const undertone = (L, a, b, C, h) => {
  if (C < 8) return L > 88 && b > 2 ? 'warm white' : b > 3 ? 'warm stone' : a < -1.5 ? 'green grey' : b < -1 ? 'cool grey' : 'true neutral'
  if (h < 50 || h >= 300) return 'warm red'
  if (h < 110) return 'warm yellow'
  if (h < 180) return 'green grey'
  return 'cool blue'
}
const hueFamily = (L, C, h) => C < 8 ? (L > 88 ? 'white' : L < 25 ? 'dark' : 'neutral') : h < 50 || h >= 330 ? 'red' : h < 110 ? 'yellow' : h < 180 ? 'green' : h < 300 ? 'blue' : 'pink'
const clean = n => n.replace(/\s+/g, ' ').replace(/\b(de|d'|au|of|and)\b/gi, m => m.toLowerCase()).replace(/^./, c => c.toUpperCase())
const out = []
for (const r of rows) {
  const hex = r.apcHex || r.epHex
  const lab = hexToLab(hex), [L, C, h] = labToLch(lab)
  let family = r.band ? BAND[r.band] : hueFamily(L, C, h)
  if (family === 'neutral' && C < 8 && L > 88) family = 'white'
  if (L < 22 && C < 15) family = 'dark'
  const num = r.number ?? official[r.slug] ?? null
  // allpaintcolours drops apostrophes ("Elephants Breath"); e-paint keeps them but lowercases.
  // Same letters on both: use e-paint's punctuation with title case.
  const letters = s => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const titled = r.epName && r.epName.split(' ').map(w => /^d'/i.test(w) ? "d'" + w.slice(2, 3).toUpperCase() + w.slice(3) : w[0].toUpperCase() + w.slice(1)).join(' ')
  const name = (titled && letters(titled) === letters(r.name) && /['’]/.test(titled) ? titled : clean(r.name)).replace(/\|/g, '/')
  out.push(`farrow-ball|${name}|${num ? `No. ${num}` : ''}|${hex}|${family}|${undertone(L, lab[1], lab[2], C, h)}`)
}
out.sort((a, b) => a.split('|')[1].localeCompare(b.split('|')[1]))
const header = `// Farrow & Ball: full range including the Archive, ${out.length} colours.
// Names: farrow-ball.com product sitemap (authoritative), cross-checked against allpaintcolours.co.uk and e-paint.co.uk.
// Hex: allpaintcolours.co.uk (matches the swatch CSS on farrow-ball.com), else e-paint.co.uk. The two agree within dE00 5 everywhere both exist.
// Numbers: e-paint.co.uk, else the farrow-ball.com page title. Some new colours have no number.
// Retrieved ${new Date().toISOString().slice(0, 10)}. Regenerate with scripts/colour-data (see README) rather than hand-edit.
`
writeFileSync(outPath, `${header}export const FARROW_BALL_ROWS = \`\n${out.join('\n')}\n\`\n`)
const fams = {}; out.forEach(l => { const f = l.split('|')[4]; fams[f] = (fams[f] || 0) + 1 })
console.log('rows', out.length, 'families', JSON.stringify(fams), 'unnumbered', out.filter(l => !l.split('|')[2]).length)
