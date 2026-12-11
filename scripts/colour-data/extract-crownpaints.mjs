// Pulls colours out of saved crownpaints.com pages: /colour/all-colours?p=1 … ?p=10
// (robots.txt allows ?p= pages; it asks for 5 s between requests).
// Usage: node extract-crownpaints.mjs page1.html … > crownpaints-crown.txt   Prints "Name|#HEX".
import { readFileSync } from 'node:fs'
const unescape = (t) => t.replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&amp;/g, '&')
const seen = new Map()
for (const file of process.argv.slice(2)) {
  const html = readFileSync(file, 'utf8')
  const card = /aria-label="View&#x20;([^"]+)"[^>]*>\s*<div class="product-image-container"><div class="blotch-image" style="background-color: &#x23;([0-9A-Fa-f]{6})/g
  for (const m of html.matchAll(card)) {
    const name = unescape(m[1]).replace(/[®™]/g, '').trim()
    if (!seen.has(name)) seen.set(name, `${name}|#${m[2].toUpperCase()}`)
  }
}
console.log([...seen.values()].sort().join('\n'))
