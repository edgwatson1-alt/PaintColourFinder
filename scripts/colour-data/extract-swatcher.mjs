// Pulls colours out of saved swatcher.ie paint-explorer pages.
// Usage: node extract-swatcher.mjs <brandSlug> page1.html page2.html … > snapshot.txt
// Prints "Name|#HEX|LRV|status" per colour (LRV blank when not given; status "current" or other).
import { readFileSync } from 'node:fs'
const [slug, ...files] = process.argv.slice(2)
const seen = new Map()
for (const file of files) {
  const html = readFileSync(file, 'utf8')
  for (const m of html.matchAll(/\{"id":"[^{}]*?"matchType":[^{}]*?\}/g)) {
    let p
    try { p = JSON.parse(m[0]) } catch { continue }
    if (p.brandSlug !== slug || !/^#[0-9a-f]{6}$/i.test(p.hex)) continue
    seen.set(p.id, `${p.name.trim()}|${p.hex.toUpperCase()}|${p.lightReflectanceValue ?? ''}|${p.status ?? ''}`)
  }
}
console.log([...seen.values()].sort().join('\n'))
