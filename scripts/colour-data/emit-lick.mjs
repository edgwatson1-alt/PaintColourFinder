import { readFileSync, writeFileSync } from 'node:fs'
import { lickRow, sortRows } from './lick-rows.mjs'
const [crossPath, engineUrl, outPath] = process.argv.slice(2)
const engine = await import(engineUrl)
const { results } = JSON.parse(readFileSync(crossPath, 'utf8'))
const rows = [], flags = []
for (const r of results) {
  const { row, flag } = lickRow(r.name, r.apcHex, engine)
  rows.push(row)
  if (flag) flags.push(flag)
}
const header = `// Lick: full range, ${rows.length} colours.
// Names: lick.com product feed (authoritative), cross-checked against allpaintcolours.co.uk and e-paint.co.uk.
// Hex: allpaintcolours.co.uk (screen approximations; compare physical samples).
// Retrieved ${new Date().toISOString().slice(0, 10)}. Regenerate rather than hand-edit.
`
writeFileSync(outPath, `${header}export const LICK_ROWS = \`\n${sortRows(rows).join('\n')}\n\`\n`)
console.log('rows', rows.length); console.log('FLAGS\n' + (flags.join('\n') || 'none'))
