// Second pass for Lick: cross-checks src/data/brands/lick.js (allpaintcolours hex) against
// Swatcher and Interior Amore snapshots ("Name|#hex" per line), then rewrites lick.js.
//  - Hex: the value at least two of the three sources agree on; otherwise the current one, flagged.
//  - Names stay as they are: the lick.com feed decides the range. Colours only the other sites list
//    (Blue 111) are discontinued, so they are reported, not added.
//  - Collaboration names ("Beige 02 Soho Farmhouse") are matched on their first two words.
// Usage: node merge-lick.mjs lick.js lick-swatcher.txt lick-interioramore.txt file:///<repo>/src/domain/colour/engine.js out.js
import { readFileSync, writeFileSync } from 'node:fs'
import { lickRow, sortRows } from './lick-rows.mjs'
const [lickPath, swPath, iaPath, engineUrl, outPath] = process.argv.slice(2)
const engine = await import(engineUrl)
const short = (name) => name.split(' ').slice(0, 2).join(' ')
const snapshot = (path) => new Map(readFileSync(path, 'utf8').split('\n').filter(l => l.includes('|'))
  .map(l => { const [name, hex] = l.trim().split('|'); return [short(name), hex.toUpperCase()] }))
const sw = snapshot(swPath), ia = snapshot(iaPath)
const current = new Map(readFileSync(lickPath, 'utf8').split('\n').filter(l => l.startsWith('lick|'))
  .map(l => { const f = l.split('|'); return [f[1], f[3]] }))

const dE = (x, y) => engine.deltaE00(engine.hexToLab(x), engine.hexToLab(y))
const rows = [], notes = []
let changed = 0, agreed = 0
for (const [name, apc] of current) {
  const votes = [apc, sw.get(name), ia.get(name)].filter(Boolean)
  const best = votes.find(h => votes.filter(v => v === h).length >= 2) ?? apc
  if (votes.length > 1 && !votes.some(h => h !== best)) agreed++
  if (best !== apc) { changed++; notes.push(`${name}: ${apc} -> ${best} (dE00 ${dE(apc, best).toFixed(1)})`) }
  if (votes.length === 3 && new Set(votes).size === 3) notes.push(`${name}: three different values, kept ${apc}`)
  const { row, flag } = lickRow(name, best, engine)
  rows.push(row); if (flag) notes.push(flag)
}
for (const name of [...sw.keys()].filter(n => !current.has(n))) notes.push(`${name}: on Swatcher only, not in the lick.com feed, so left out`)

const header = `// Lick: full range, ${rows.length} colours.
// Names: lick.com product feed (authoritative).
// Hex: the value at least two of allpaintcolours.co.uk, swatcher.ie and interioramore.com agree on
// (screen approximations; compare physical samples). ${agreed} colours agree on every source they appear on.
// Retrieved ${new Date().toISOString().slice(0, 10)}. Regenerate with scripts/colour-data (see README) rather than hand-edit.
`
writeFileSync(outPath, `${header}export const LICK_ROWS = \`\n${sortRows(rows).join('\n')}\n\`\n`)
console.log(`rows ${rows.length}, hex changed ${changed}`)
console.log(notes.join('\n'))
