// Draws a scheme as a portrait, phone-friendly PNG and shares it.

const W = 1080
const H = 1350

function textColourFor(hex) {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
    v /= 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luminance > 0.36 ? '#111111' : '#FFFFFF'
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text
  let t = text
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1)
  return `${t}…`
}

/** rows: [{ role, name, detail, hex }] */
export function drawSchemeImage(canvas, { title, subtitle, rows }) {
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const font = 'system-ui, "Segoe UI", Roboto, sans-serif'

  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = '#111111'
  ctx.font = `700 56px ${font}`
  ctx.fillText(fitText(ctx, title, W - 120), 60, 110)
  ctx.font = `400 34px ${font}`
  ctx.fillStyle = '#555555'
  ctx.fillText(fitText(ctx, subtitle, W - 120), 60, 160)

  const top = 210
  const bottom = H - 90
  const gap = 12
  const bandH = (bottom - top - gap * (rows.length - 1)) / rows.length

  rows.forEach((row, i) => {
    const y = top + i * (bandH + gap)
    ctx.fillStyle = row.hex
    ctx.fillRect(60, y, W - 120, bandH)
    ctx.strokeStyle = '#999999'
    ctx.lineWidth = 2
    ctx.strokeRect(60, y, W - 120, bandH)

    const ink = textColourFor(row.hex)
    ctx.fillStyle = ink
    ctx.font = `600 28px ${font}`
    ctx.fillText(row.role.toUpperCase(), 90, y + 44)
    ctx.font = `700 40px ${font}`
    ctx.fillText(fitText(ctx, row.name, W - 200), 90, y + Math.min(bandH - 20, 96))
    if (row.detail && bandH > 120) {
      ctx.font = `400 28px ${font}`
      ctx.fillText(fitText(ctx, row.detail, W - 200), 90, y + Math.min(bandH - 14, 136))
    }
  })

  ctx.fillStyle = '#555555'
  ctx.font = `400 26px ${font}`
  ctx.fillText('UK Paint Colour Finder · screen colours are indicative', 60, H - 40)
  return canvas
}

export function schemeText({ title, rows }) {
  return [title, ...rows.map(r => `• ${r.role}: ${r.name}${r.detail ? ` (${r.detail})` : ''}`)].join('\n')
}

export async function shareSchemeToWhatsApp(scheme, { doc = document, nav = navigator, win = window } = {}) {
  const canvas = drawSchemeImage(doc.createElement('canvas'), scheme)
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
  const text = schemeText(scheme)

  if (blob && typeof File !== 'undefined') {
    const file = new File([blob], 'paint-scheme.png', { type: 'image/png' })
    if (nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file], title: scheme.title, text: scheme.title })
        return 'shared'
      } catch (err) {
        if (err?.name === 'AbortError') return 'cancelled'
      }
    }
    // Fallback: save the image so it can be attached, then open WhatsApp with the text.
    const url = URL.createObjectURL(blob)
    const a = doc.createElement('a')
    a.href = url
    a.download = 'paint-scheme.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
  win.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  return 'fallback'
}
