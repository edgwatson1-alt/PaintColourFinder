// Pulls colours out of a saved interioramore.com/colours/<brand> page.
// Usage: node extract-interioramore.mjs page.html [brand prefix to strip, e.g. "Crown Paints"] > snapshot.txt   Prints "Name|#HEX" per colour.
// Reads both the page's embedded JSON and the swatch titles, whichever the page has.
import { readFileSync } from 'node:fs'
const html = readFileSync(process.argv[2], 'utf8')
const prefix = process.argv[3] ? `${process.argv[3]} ` : ''
const seen = new Map()
for (const m of html.matchAll(/\\"hex\\":\\"(#[0-9a-fA-F]{6})\\",\\"name\\":\\"((?:[^"\\]|\\\\.)+?)\\"/g)) {
  seen.set(m[2], `${m[2].replace(/\\\\u0026/g, '&').replace(/\\\\(.)/g, '$1').trim()}|${m[1].toUpperCase()}`)
}
// Brand pages also carry each swatch as title="Name (#hex)" (Interior Amore only shows the
// first 300 of a big range; the rest load through /api/, which robots.txt asks crawlers to avoid).
const unescape = (t) => t.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').trim()
for (const m of html.matchAll(/title="([^"(]+?) \((#[0-9a-fA-F]{6})\)"/g)) {
  const full = unescape(m[1])
  const name = prefix && full.startsWith(prefix) ? full.slice(prefix.length) : full
  if (![...seen.values()].some(v => v.startsWith(`${name}|`))) seen.set(name, `${name}|${m[2].toUpperCase()}`)
}
console.log([...seen.values()].sort().join('\n'))
