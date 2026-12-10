import { test } from 'vitest'
import assert from 'node:assert/strict'
import { hexToRgb, labToLch, deltaE00, nearest, labelDelta, hexToLab, lchToLab, relatedColours, RELATIONSHIPS, reworkTargets } from '../../src/colour/engine.js'
import { WOOD_COLOURS } from '../../src/data/woods.js'
import { schemeText, shareSchemeToWhatsApp } from '../../src/share/schemeImage.js'
import { vi } from 'vitest'
import { PAINTS, BRANDS } from '../../src/data/paints.js'

const close = (actual, expected, tol = 1e-4, msg) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${msg ?? ''} expected ${expected}, got ${actual}`)

test('hexToRgb parses 6-digit hex', () => {
  assert.deepEqual(hexToRgb('#000000'), [0, 0, 0])
  assert.deepEqual(hexToRgb('#FFFFFF'), [255, 255, 255])
  assert.deepEqual(hexToRgb('#3F5D63'), [63, 93, 99])
})

test('labToLch converts and keeps hue in [0, 360)', () => {
  const [L, C, h] = labToLch([50, 0, -10])
  assert.equal(L, 50)
  close(C, 10)
  close(h, 270)
  assert.deepEqual(labToLch([40, 3, 4]).slice(0, 2), [40, 5])
})

// Reference pairs from Sharma, Wu & Dalal (2005), "The CIEDE2000 colour-difference formula".
const SHARMA = [
  [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
  [[50, 3.1571, -77.2803], [50, 0, -82.7485], 2.8615],
  [[50, 2.8361, -74.02], [50, 0, -82.7485], 3.4412],
  [[50, -1.3802, -84.2814], [50, 0, -82.7485], 1.0],
  [[50, 0, 0], [50, -1, 2], 2.3669],
  [[50, -1, 2], [50, 0, 0], 2.3669],
  [[50, 2.49, -0.001], [50, -2.49, 0.0009], 7.1792],
  [[50, 2.49, -0.001], [50, -2.49, 0.001], 7.1792],
  [[50, 2.49, -0.001], [50, -2.49, 0.0011], 7.2195],
  [[50, 2.49, -0.001], [50, -2.49, 0.0012], 7.2195],
  [[50, -0.001, 2.49], [50, 0.0009, -2.49], 4.8045],
  [[50, -0.001, 2.49], [50, 0.001, -2.49], 4.8045],
  [[50, -0.001, 2.49], [50, 0.0011, -2.49], 4.7461],
  [[50, 2.5, 0], [50, 0, -2.5], 4.3065],
  [[50, 2.5, 0], [73, 25, -18], 27.1492],
  [[50, 2.5, 0], [61, -5, 29], 22.8977],
  [[50, 2.5, 0], [56, -27, -3], 31.903],
  [[50, 2.5, 0], [58, 24, 15], 19.4535],
  [[50, 2.5, 0], [50, 3.1736, 0.5854], 1.0],
  [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
  [[63.0109, -31.0961, -5.8663], [62.8187, -29.7946, -4.0864], 1.263],
  [[61.2901, 3.7196, -5.3901], [61.4292, 2.248, -4.962], 1.8731],
  [[35.0831, -44.1164, 3.7933], [35.0232, -40.0716, 1.5901], 1.8645],
  [[22.7233, 20.0904, -46.694], [23.0331, 14.973, -42.5619], 2.0373],
  [[36.4612, 47.858, 18.3852], [36.2715, 50.5065, 21.2231], 1.4146],
  [[90.8027, -2.0831, 1.441], [91.1528, -1.6435, 0.0447], 1.4441],
  [[90.9257, -0.5406, -0.9208], [88.6381, -0.8985, -0.7239], 1.5381],
  [[6.7747, -0.2908, -2.4247], [5.8714, -0.0985, -2.2286], 0.6377],
  [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
]

test('deltaE00 matches the Sharma 2005 reference data', () => {
  for (const [lab1, lab2, expected] of SHARMA) {
    close(deltaE00(lab1, lab2), expected, 1e-4, `${JSON.stringify(lab1)} vs ${JSON.stringify(lab2)}:`)
  }
})

test('deltaE00 is zero for identical colours and symmetric', () => {
  assert.equal(deltaE00([60, 10, -20], [60, 10, -20]), 0)
  assert.equal(deltaE00([0, 0, 0], [0, 0, 0]), 0)
  close(deltaE00([40, 30, 10], [70, -5, 22]), deltaE00([70, -5, 22], [40, 30, 10]), 1e-9)
})

test('nearest ranks the given list by deltaE and respects limit', () => {
  const paints = [
    { id: 'far', lab: [20, 40, 40] },
    { id: 'exact', lab: [50, 0, 0] },
    { id: 'near', lab: [52, 1, 0] },
  ]
  const result = nearest(paints, [50, 0, 0], 2)
  assert.deepEqual(result.map(p => p.id), ['exact', 'near'])
  assert.equal(result[0].delta, 0)
  assert.equal(nearest(paints, [50, 0, 0]).length, 3)
  assert.deepEqual(nearest([], [50, 0, 0], 3), [])
})

test('nearest does not mutate input and tolerates items without an id', () => {
  const paints = [{ lab: [63, 5, 24] }, { id: 'b', lab: [63, 5, 24] }]
  const result = nearest(paints, [63, 5, 24], 2)
  assert.equal(result.length, 2)
  assert.equal('delta' in paints[0], false)
})

test('nearest works with real paint data the way the app calls it', () => {
  const target = PAINTS[0]
  const [first] = nearest(PAINTS, target.lab, 3)
  assert.equal(first.id, target.id)
  assert.equal(first.delta, 0)
})

test('labelDelta thresholds', () => {
  assert.equal(labelDelta(0), 'Near identical')
  assert.equal(labelDelta(1), 'Very close')
  assert.equal(labelDelta(2), 'Close')
  assert.equal(labelDelta(5), 'Related')
  assert.equal(labelDelta(10), 'Loose')
})

test('paint data is well formed', () => {
  const brandIds = new Set(BRANDS.map(b => b.id))
  const ids = new Set()
  for (const p of PAINTS) {
    assert.match(p.hex, /^#[0-9A-Fa-f]{6}$/, `${p.id} hex`)
    assert.ok(brandIds.has(p.brand), `${p.id} has unknown brand ${p.brand}`)
    assert.ok(!ids.has(p.id), `duplicate id ${p.id}`)
    ids.add(p.id)
    assert.equal(p.lab.length, 3)
    assert.ok(p.lab.every(Number.isFinite), `${p.id} lab`)
    assert.ok(p.lab[0] >= 0 && p.lab[0] <= 100, `${p.id} L*`)
  }
})

// Independent sRGB (D65) -> CIELAB reference using the exact CIE constants.
function referenceLab(hex) {
  const lin = hexToRgb(hex).map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  const [r, g, b] = lin
  const xyz = [
    (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047,
    0.2126729 * r + 0.7151522 * g + 0.072175 * b,
    (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883,
  ]
  const f = t => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116)
  const [fx, fy, fz] = xyz.map(f)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

test('referenceLab sanity: sRGB red is (53.24, 80.09, 67.20)', () => {
  const [L, a, b] = referenceLab('#FF0000')
  close(L, 53.24, 0.01)
  close(a, 80.09, 0.01)
  close(b, 67.2, 0.01)
})

test('paint Lab values match an independent sRGB -> Lab conversion', () => {
  for (const p of PAINTS) {
    const ref = referenceLab(p.hex)
    p.lab.forEach((v, i) => close(v, ref[i], 0.02, `${p.id} lab[${i}]:`))
  }
})

test('hexToLab matches the paint data conversion', () => {
  for (const p of PAINTS) p.lab.forEach((v, i) => close(hexToLab(p.hex)[i], v, 0.011, `${p.id}[${i}]`))
})

test('lchToLab round-trips with labToLch', () => {
  const lab = [55, -20, 35]
  lchToLab(labToLch(lab)).forEach((v, i) => close(v, lab[i], 1e-9))
})

test('relatedColours gives each relationship its own targets', () => {
  const main = PAINTS.find(p => p.id === 'farrow-ball-hague-blue')
  const result = relatedColours(PAINTS, main)
  assert.equal(result.length, RELATIONSHIPS.length)
  for (const rel of result) {
    assert.equal(rel.paints.length, 3, rel.name)
    assert.equal(new Set(rel.paints.map(p => p.id)).size, 3, `${rel.name} repeats a paint`)
    assert.ok(!rel.paints.some(p => p.id === main.id), `${rel.name} includes the main paint`)
  }
  assert.ok(new Set(result.map(r => r.paints.map(p => p.id).join())).size >= 4, 'sections should differ')
  // Complementary picks should sit far round the hue wheel from the main paint.
  const mainHue = labToLch(main.lab)[2]
  const comp = result.find(r => r.name === 'Complementary').paints[0]
  const diff = Math.abs(((labToLch(comp.lab)[2] - mainHue + 540) % 360) - 180) // hue distance, 0-180
  assert.ok(diff > 90, `complementary hue should be far round the wheel: ${labToLch(comp.lab)[2]} vs main ${mainHue}`)
})

test('relatedColours copes with a tiny palette', () => {
  const few = PAINTS.slice(0, 2)
  for (const rel of relatedColours(few, few[0])) assert.ok(rel.paints.length <= 1)
})

test('wood colours are well formed and distinct', () => {
  assert.ok(WOOD_COLOURS.length >= 15)
  assert.equal(new Set(WOOD_COLOURS.map(w => w.id)).size, WOOD_COLOURS.length)
  assert.equal(new Set(WOOD_COLOURS.map(w => w.hex)).size, WOOD_COLOURS.length)
  WOOD_COLOURS.forEach(w => assert.ok(w.lab.every(Number.isFinite)))
})

test('schemeText lists every section', () => {
  const text = schemeText({ title: 'My paint scheme', rows: [{ role: 'Walls 60%', name: 'Hague Blue', detail: 'Farrow & Ball No. 30' }, { role: 'Floor', name: 'Oak floor', detail: '' }] })
  assert.equal(text, 'My paint scheme\n• Walls 60%: Hague Blue (Farrow & Ball No. 30)\n• Floor: Oak floor')
})

test('share falls back to saving the image and opening WhatsApp when files cannot be shared', async () => {
  const clicks = []
  const canvas = { getContext: () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 1 }) : () => {}), set: (t, k, v) => { t[k] = v; return true } }), toBlob: cb => cb(new Blob(['x'], { type: 'image/png' })) }
  const doc = { createElement: tag => (tag === 'canvas' ? canvas : { click() { clicks.push(this.download) } }) }
  const open = vi.fn()
  globalThis.URL.createObjectURL ??= () => 'blob:x'
  globalThis.URL.revokeObjectURL ??= () => {}
  const result = await shareSchemeToWhatsApp({ title: 'T', subtitle: 's', rows: [{ role: 'Walls', name: 'A', hex: '#ffffff' }] }, { doc, nav: {}, win: { open } })
  assert.equal(result, 'fallback')
  assert.deepEqual(clicks, ['paint-scheme.png'])
  assert.match(open.mock.calls[0][0], /^https:\/\/wa\.me\/\?text=T%0A/)
})

test('reworkTargets: null without anchors, pulls towards kept colours otherwise', () => {
  assert.equal(reworkTargets([40, 0, -20], []), null)
  const main = [40, 0, -20]
  const warm = [[60, 20, 30]]
  const t = reworkTargets(main, warm)
  assert.ok(t.secondary[2] > main[2], 'secondary should lean warmer than the cool main')
  assert.ok(t.trim[0] > 85 && t.trim[2] > 0, 'trim is light and leans warm')
  const [, , accentHue] = labToLch(t.accent)
  close(accentHue, labToLch(warm[0])[2], 1e-6, 'accent echoes the kept hue')
})

test('Lick: full range of 109 colours from lick.com, each once, with a valid hex', () => {
  const lick = PAINTS.filter(p => p.brand === 'lick')
  assert.equal(lick.length, 109)
  assert.equal(new Set(lick.map(p => p.name)).size, 109)
  // Spot-check across families, including newer colours not on every reference site.
  for (const name of ['Pure Brilliant White 00', 'White 08', 'Beige 02', 'Greige 02', 'Grey 08', 'Pink 13', 'Green 05', 'Green 170', 'Green 23', 'Blue 20', 'Red 07', 'Yellow 09', 'Black 02', 'Purple 06', 'Teal 06', 'Orange 05', 'Taupe 05', 'Brown 02']) {
    assert.ok(lick.some(p => p.name === name), `missing ${name}`)
  }
  assert.ok(!lick.some(p => p.name === 'Blue 111'), 'discontinued Blue 111 should not be listed')
  for (const p of lick) assert.match(p.hex, /^#[0-9A-F]{6}$/, p.name)
  const known = { 'Beige 09': '#C9BCA7', 'Green 06': '#414842', 'Red 03': '#C3867B', 'Blue 01': '#C9CFCA' }
  for (const [name, hex] of Object.entries(known)) assert.equal(lick.find(p => p.name === name).hex, hex, name)
})

test('Farrow & Ball: full range of 302 colours including the Archive', () => {
  const fb = PAINTS.filter(p => p.brand === 'farrow-ball')
  assert.equal(fb.length, 302)
  assert.equal(new Set(fb.map(p => p.name)).size, 302)
  const byName = Object.fromEntries(fb.map(p => [p.name, p]))
  const known = {
    'Hague Blue': ['No. 30', '#3F4D57'],
    "Elephant's Breath": ['No. 229', null],
    'Archive': ['No. 227', null],
    'Pointing': ['No. 2003', null],
    "Terre d'Egypte": [null, null],
    'Kakelugn': ['No. 317', null],
    'Duster': ['No. 319', null],
  }
  for (const [name, [code, hex]] of Object.entries(known)) {
    assert.ok(byName[name], `missing ${name}`)
    if (code) assert.equal(byName[name].code, code, `${name} number`)
    if (hex) assert.equal(byName[name].hex, hex, `${name} hex`)
  }
  // Archive colours keep their letter-prefixed numbers.
  assert.ok(fb.some(p => /^No\. [A-Z]+\d+$/.test(p.code)), 'archive codes like No. W9')
  for (const p of fb) assert.match(p.hex, /^#[0-9A-F]{6}$/, p.name)
})

test('Little Greene: 370 numbered colours across Colours of England, Scales, Archive and 2026', () => {
  const lg = PAINTS.filter(p => p.brand === 'little-greene')
  assert.equal(lg.length, 370)
  assert.equal(new Set(lg.map(p => p.name)).size, 370)
  assert.equal(new Set(lg.map(p => p.code)).size, 370, 'numbers are unique')
  const byName = Object.fromEntries(lg.map(p => [p.name, p]))
  const known = {
    "Hicks' Blue": ['208', '#415968'],
    'Dorchester Pink': ['213', null],
    'Slaked Lime - Dark': [null, '#CDCABC'],
    'Córdoba': ['277', '#493B3C'],
    'Brûlée': ['357', null],
    'Bone China Blue - Faint': ['325', null],
    'Ho Ho Green': ['305', null],
    'Down': ['242', null],
  }
  for (const [name, [code, hex]] of Object.entries(known)) {
    assert.ok(byName[name], `missing ${name}`)
    if (code) assert.equal(byName[name].code, code, `${name} number`)
    if (hex) assert.equal(byName[name].hex, hex, `${name} hex`)
  }
  assert.equal(byName['Brûlée'].id, 'little-greene-brulee')
  for (const p of lg) {
    assert.match(p.code, /^\d+$/, p.name)
    assert.match(p.hex, /^#[0-9A-F]{6}$/, p.name)
    assert.doesNotMatch(p.name, / - - /, p.name)
  }
})

test('Farrow & Ball archive codes keep their letter prefixes', () => {
  const fb = PAINTS.filter(p => p.brand === 'farrow-ball')
  assert.ok(fb.some(p => /^No\. [A-Z]+\d+$/.test(p.code)), 'archive codes like No. W9')
  for (const p of fb) assert.match(p.hex, /^#[0-9A-F]{6}$/, p.name)
})

test('Instagram hashtags: brand + colour first, then the colour, then the brand', async () => {
  const { colourHashtags, hashtagUrl } = await import('../../src/share/instagram.js')
  const byName = (brand, name) => PAINTS.find(p => p.brand === brand && p.name === name)
  assert.deepEqual(colourHashtags(byName('farrow-ball', "Elephant's Breath")), ['farrowandballelephantsbreath', 'elephantsbreath', 'farrowandball'])
  assert.deepEqual(colourHashtags(byName('little-greene', "Hicks' Blue")), ['littlegreenehicksblue', 'hicksblue', 'littlegreene'])
  // Numbered names are too generic on their own.
  assert.deepEqual(colourHashtags(byName('lick', 'Beige 09')), ['lickbeige09', 'lick'])
  assert.deepEqual(colourHashtags(byName('little-greene', 'Brûlée')), ['littlegreenebrulee', 'littlegreene'])
  assert.equal(hashtagUrl('elephantsbreath'), 'https://www.instagram.com/explore/tags/elephantsbreath/')
  for (const p of PAINTS) for (const t of colourHashtags(p)) assert.match(t, /^[a-z0-9]+$/, `${p.brand} ${p.name}`)
})

test('Instagram post links are recognised and made canonical', async () => {
  const { instagramPostUrl } = await import('../../src/share/instagram.js')
  assert.equal(instagramPostUrl('https://www.instagram.com/p/AbC_d-12/'), 'https://www.instagram.com/p/AbC_d-12/')
  assert.equal(instagramPostUrl(' instagram.com/p/x '), 'https://www.instagram.com/p/x/')
  assert.equal(instagramPostUrl('https://instagram.com/reel/XyZ?igsh=abc'), 'https://www.instagram.com/reel/XyZ/')
  assert.equal(instagramPostUrl('https://www.instagram.com/someone/p/XyZ/'), 'https://www.instagram.com/p/XyZ/')
  assert.equal(instagramPostUrl('https://www.instagram.com/explore/tags/hagueblue/'), null)
  assert.equal(instagramPostUrl('https://evil-instagram.com/p/XyZ/'), null)
  assert.equal(instagramPostUrl('javascript:alert(1)'), null)
  assert.equal(instagramPostUrl('not a url'), null)
})

test('room preview prompt lists each paint with brand and hex, and the light', async () => {
  const { roomPreviewPrompt, claudeUrl, chatGptUrl } = await import('../../src/share/roomPreview.js')
  const prompt = roomPreviewPrompt({
    roomType: 'Bedroom', orientation: 'N',
    roles: [
      { key: 'main', paint: { name: 'Hague Blue', brandName: 'Farrow & Ball', code: 'No. 30', hex: '#3f4a52' } },
      { key: 'secondary', paint: { name: 'Pointing', brandName: 'Farrow & Ball', code: 'No. 2003', hex: '#efe9dc' } },
      { key: 'floor', paint: { name: 'Oak floor', hex: '#b89a73' }, kept: true },
    ],
  })
  assert.match(prompt, /photo of my bedroom/)
  assert.match(prompt, /Main walls \(about 60% of the room\): Hague Blue by Farrow & Ball No\. 30 \(#3F4A52\)/)
  assert.match(prompt, /Other walls or a feature wall \(about 30%\): Pointing/)
  assert.match(prompt, /Floor: keep as it is \(close to Oak floor \(#B89A73\)\)/)
  assert.match(prompt, /faces north/)
  assert.match(prompt, /Only change the paint colours/)
  assert.ok(claudeUrl(prompt).startsWith('https://claude.ai/new?q=This%20is'))
  assert.ok(chatGptUrl(prompt).startsWith('https://chatgpt.com/?q='))
})
