// Cross-checks a brand file in src/data/brands against other sources and rewrites it.
// Usage: node merge-brand.mjs <brand file> <repo url> <source label>=<snapshot> … [--out file]
//   repo url: file:///<repo>/ (for the colour engine and family rules)
//   snapshots: "Name|#HEX[|LRV|status]" per line (extract-swatcher.mjs, extract-interioramore.mjs)
// Rules:
//  - Names match ignoring case, punctuation and "&"/"and".
//  - Hex: two sources within dE00 1.5 of each other agree. The agreed value wins; ties keep the
//    current value. With no agreement the current value stays, flagged if a source is over dE00 5 away.
//  - LRV: a source's published LRV is added (7th column) when its hex agrees with the final one.
//  - New colours: added when two sources list them with agreeing hex and none says discontinued.
import { readFileSync, writeFileSync } from 'node:fs'
const args = process.argv.slice(2)
const outAt = args.indexOf('--out')
const outPath = outAt >= 0 ? args.splice(outAt, 2)[1] : args[0]
const [brandPath, repoUrl, ...sourceArgs] = args
const { deltaE00, hexToLab, labToLch } = await import(new URL('src/domain/colour/engine.js', repoUrl))
const { familyOf } = await import(new URL('src/domain/paints/family.js', repoUrl))

const AGREE = 1.5, FAR = 5
// Matching names: ignore case, accents, punctuation, "&"/"and", ™ and a trailing "No. 189" (Crown).
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/™|®/g, '').replace(/\s+no\.?\s*\d+\s*$/, '').replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const dE = (x, y) => deltaE00(hexToLab(x), hexToLab(y))

const sources = sourceArgs.map(arg => {
  const [label, path] = arg.split('=')
  const byName = new Map()
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const [name, hex, lrv, status] = line.trim().split('|')
    if (name && /^#[0-9A-F]{6}$/i.test(hex || '')) byName.set(norm(name), { name, hex: hex.toUpperCase(), lrv, status })
  }
  return { label, byName }
})

const text = readFileSync(brandPath, 'utf8').replace(/\r\n/g, '\n') // files may have Windows line endings
const exportName = text.match(/export const (\w+)/)[1]
const brand = text.match(/^(\S+?)\|/m)[1]
const rows = text.split('\n').filter(l => l.startsWith(`${brand}|`)).map(l => l.split('|'))

// The hex most sources agree on, or null when no two agree.
function agreed(values) {
  let best = null, bestSupport = 1
  for (const v of values) {
    const support = values.filter(w => dE(v, w) <= AGREE).length
    if (support > bestSupport) { best = v; bestSupport = support }
  }
  return best
}

const undertone = (hex) => {
  const lab = hexToLab(hex), [L, C, h] = labToLch(lab)
  if (C < 8) return L > 88 && lab[2] > 2 ? 'warm white' : lab[2] > 3 ? 'warm stone' : lab[1] < -1.5 ? 'green grey' : lab[2] < -1 ? 'cool grey' : 'true neutral'
  return h < 50 || h >= 300 ? 'warm red' : h < 110 ? 'warm yellow' : h < 180 ? 'green grey' : 'cool blue'
}

const notes = [], counts = { changed: 0, agreedAll: 0, lrv: 0, added: 0, flagged: 0 }
const have = new Set()
for (const row of rows) {
  const key = norm(row[1]); have.add(key)
  const found = sources.map(s => s.byName.get(key)).filter(Boolean)
  const values = [row[3], ...found.map(f => f.hex)]
  const best = agreed(values)
  if (found.length && values.every(v => dE(v, row[3]) <= AGREE)) counts.agreedAll++
  if (best && dE(best, row[3]) > AGREE) {
    notes.push(`${row[1]}: ${row[3]} -> ${best} (dE00 ${dE(best, row[3]).toFixed(1)})`)
    row[3] = best; counts.changed++
  } else if (!best && found.some(f => dE(f.hex, row[3]) > FAR)) {
    notes.push(`${row[1]}: no agreement, kept ${row[3]} (others ${found.map(f => f.hex).join(', ')})`); counts.flagged++
  }
  const withLrv = found.find(f => f.lrv && dE(f.hex, row[3]) <= AGREE)
  if (!row[6] && withLrv) { row[6] = String(Number(withLrv.lrv)); counts.lrv++ }
}

const candidates = new Map()
for (const s of sources) for (const [key, f] of s.byName) if (!have.has(key)) (candidates.get(key) ?? candidates.set(key, []).get(key)).push(f)
for (const [, found] of candidates) {
  if (found.length < 2 || found.some(f => f.status && f.status !== 'current')) continue
  const best = agreed(found.map(f => f.hex))
  if (!best) continue
  const name = found.find(f => f.name !== f.name.toUpperCase())?.name ?? found[0].name.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())
  const lrv = found.find(f => f.lrv)?.lrv
  rows.push([brand, name, '', best, familyOf(hexToLab(best)), undertone(best), ...(lrv ? [String(Number(lrv))] : [])])
  notes.push(`${name}: added (${best})`); counts.added++
}

rows.sort((a, b) => a[1].localeCompare(b[1], 'en', { numeric: true }))
// Keep the file's own comment (with the new count); replace any earlier cross-check lines with this run's.
const header = text.slice(0, text.indexOf('export const'))
  .split('\n').filter(l => !l.startsWith('// Cross-checked') && !l.startsWith('//   ')).join('\n')
  .replace(/\(\d+\)\./, `(${rows.length}).`)
  + `// Cross-checked ${new Date().toISOString().slice(0, 10)} against ${sources.map(s => s.label).join(', ')} (scripts/colour-data/merge-brand.mjs):\n`
  + `//   hex agreed by two sources wins; published LRV (7th column) where a source gives one.\n`
writeFileSync(outPath, `${header}export const ${exportName} = \`\n${rows.map(r => r.join('|')).join('\n')}\n\`\n`)
console.log(`${brand}: rows ${rows.length}, all sources agree ${counts.agreedAll}, hex changed ${counts.changed}, flagged ${counts.flagged}, LRV added ${counts.lrv}, added ${counts.added}`)
console.log(notes.join('\n'))
