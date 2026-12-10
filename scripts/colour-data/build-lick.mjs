// Usage: node build-lick.mjs <lick-feed.json> <epaint-names.txt> <engine.js file URL> <out.json>
import { readFileSync, writeFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
const [feedPath, epaintPath, engineUrl, outPath] = process.argv.slice(2)
const { deltaE00, hexToLab } = await import(engineUrl)
const feed = JSON.parse(readFileSync(feedPath, 'utf8')).products
const epaint = new Set(readFileSync(epaintPath, 'utf8').split('\n').map(s => s.trim()).filter(Boolean))
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; colour-research)' }
const sleep = ms => new Promise(r => setTimeout(r, ms))

// Minimal PNG decoder (8-bit RGB/RGBA, non-interlaced).
function decodePng(buf) {
  let pos = 8, w, h, ctype, idat = []
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('ascii', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len)
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); if (data[8] !== 8 || data[12] !== 0) throw new Error('unsupported png'); ctype = data[9] }
    if (type === 'IDAT') idat.push(data)
    pos += 12 + len
  }
  const bpp = ctype === 6 ? 4 : ctype === 2 ? 3 : null
  if (!bpp) throw new Error('png colour type ' + ctype)
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride)
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0
      let v = line[x]
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
      out[y * stride + x] = v & 255
    }
  }
  return { w, h, bpp, px: out }
}
// Average the centre square; also report spread so we can tell flat swatches from photos.
function centreColour({ w, h, bpp, px }, frac = 0.3) {
  const x0 = Math.floor(w * (0.5 - frac / 2)), x1 = Math.ceil(w * (0.5 + frac / 2)), y0 = Math.floor(h * (0.5 - frac / 2)), y1 = Math.ceil(h * (0.5 + frac / 2))
  const s = [0, 0, 0], all = []
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * bpp; const c = [px[i], px[i + 1], px[i + 2]]; all.push(c); c.forEach((v, k) => (s[k] += v)) }
  const mean = s.map(v => Math.round(v / all.length))
  const spread = Math.sqrt(all.reduce((t, c) => t + c.reduce((u, v, k) => u + (v - mean[k]) ** 2, 0), 0) / all.length)
  return { hex: '#' + mean.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase(), spread: Math.round(spread * 10) / 10 }
}

const results = []
for (const p of feed) {
  const name = p.title.trim()
  const row = { name, handle: p.handle, tags: p.tags, inEpaint: epaint.has(name) }
  const img = p.images.find(i => /Sample/i.test(i.src)) || p.images.find(i => /Retail_Round/i.test(i.src))
  try {
    if (img) {
      const r = await fetch(`${img.src}&width=60&height=60&crop=center&format=png`, { headers: UA })
      if (r.ok) Object.assign(row, { lickSample: centreColour(decodePng(Buffer.from(await r.arrayBuffer()))), lickImage: img.src.split('/').pop().split('?')[0] })
    }
  } catch (e) { row.lickError = String(e.message) }
  await sleep(600)
  try {
    const r = await fetch(`https://allpaintcolours.co.uk/lick/${p.handle}/`, { headers: UA })
    row.apcStatus = r.status
    if (r.ok) {
      const html = await r.text()
      row.apcHex = html.match(/Hex[:\s]+(#[0-9A-Fa-f]{6})/)?.[1]?.toUpperCase() || null
      row.apcLrv = html.match(/LRV[^0-9]{0,40}?(\d{1,3}(?:\.\d)?)/)?.[1] || null
    }
  } catch (e) { row.apcError = String(e.message) }
  if (row.apcHex && row.lickSample) row.dE = Math.round(deltaE00(hexToLab(row.apcHex), hexToLab(row.lickSample.hex)) * 10) / 10
  results.push(row)
  console.log([name, row.apcHex, row.lickSample?.hex, row.lickSample?.spread, row.dE, row.inEpaint ? 'epaint' : 'NOT-in-epaint'].join(' | '))
  await sleep(600)
}
const feedNames = new Set(results.map(r => r.name))
const summary = {
  lickCount: results.length,
  apcWithHex: results.filter(r => r.apcHex).length,
  lickSampled: results.filter(r => r.lickSample).length,
  notInEpaint: results.filter(r => !r.inEpaint).map(r => r.name),
  epaintNotOnLick: [...epaint].filter(n => !feedNames.has(n)),
}
writeFileSync(outPath, JSON.stringify({ summary, results }, null, 2))
console.log('SUMMARY', JSON.stringify(summary))
