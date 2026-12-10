import { readFileSync, writeFileSync } from 'node:fs'
const [crossPath, engineUrl, outPath] = process.argv.slice(2)
const { hexToLab, labToLch } = await import(engineUrl)
const { results } = JSON.parse(readFileSync(crossPath, 'utf8'))
const TAG_FAMILY = { white: 'white', beige: 'neutral', greige: 'neutral', taupe: 'neutral', brown: 'neutral', grey: 'grey', blue: 'blue', teal: 'blue', green: 'green', yellow: 'yellow', orange: 'red', red: 'red', pink: 'pink', purple: 'pink', black: 'dark' }
// Which hue ranges are plausible for each Lick family tag (CIELCh hue, degrees). Neutrals skip the check.
const HUE_OK = { blue: [150, 300], teal: [130, 260], green: [80, 200], yellow: [55, 110], orange: [25, 80], red: [0, 50, 340, 360], pink: [0, 70, 300, 360], purple: [270, 360, 0, 40] }
const undertone = (L, a, b, C, h) => {
  if (C < 8) return L > 88 && b > 2 ? 'warm white' : b > 3 ? 'warm stone' : a < -1.5 ? 'green grey' : b < -1 ? 'cool grey' : 'true neutral'
  if (h < 50 || h >= 300) return 'warm red'
  if (h < 110) return 'warm yellow'
  if (h < 180) return 'green grey'
  return 'cool blue'
}
const inHue = (h, r) => (r[0] <= h && h <= r[1]) || (r.length > 2 && r[2] <= h && h <= r[3])
const rows = [], flags = []
for (const r of results) {
  const tag = r.name.split(' ')[0].toLowerCase().replace('pure', 'white')
  const family = TAG_FAMILY[tag]
  if (!family) flags.push(`${r.name}: unknown family tag ${tag}`)
  const lab = hexToLab(r.apcHex), [L, C, h] = labToLch(lab)
  if (HUE_OK[tag] && C >= 8 && !inHue(h, HUE_OK[tag])) flags.push(`${r.name} ${r.apcHex}: hue ${h.toFixed(0)} looks off for "${tag}"`)
  rows.push(`lick|${r.name}|${r.name}|${r.apcHex}|${family}|${undertone(L, lab[1], lab[2], C, h)}`)
}
const header = `// Lick: full range, ${rows.length} colours.
// Names: lick.com product feed (authoritative), cross-checked against allpaintcolours.co.uk and e-paint.co.uk.
// Hex: allpaintcolours.co.uk (screen approximations; compare physical samples).
// Retrieved ${new Date().toISOString().slice(0, 10)}. Regenerate rather than hand-edit.
`
writeFileSync(outPath, `${header}export const LICK_ROWS = \`\n${rows.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).join('\n')}\n\`\n`)
console.log('rows', rows.length); console.log('FLAGS\n' + (flags.join('\n') || 'none'))
