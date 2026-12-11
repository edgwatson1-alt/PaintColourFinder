// Draws a scheme as a portrait, phone-friendly PNG and shares it.

const W = 1080
const H = 1350
export const SITE_URL = `edwardwatson.com${(import.meta.env?.BASE_URL || '/PaintColourFinder/').replace(/\/$/, '')}`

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
  const bottom = H - 140
  const gap = 12
  const bandH = (bottom - top - gap * (rows.length - 1)) / rows.length
  // Fonts shrink for short bands so the lines never collide.
  const scale = Math.max(0.6, Math.min(1, bandH / 130))
  const nameSize = Math.round(40 * scale)
  const roleSize = Math.round(24 * scale)
  const detailSize = Math.round(26 * scale)
  const lineGap = Math.round(12 * scale)
  const showDetail = bandH >= nameSize + lineGap + detailSize + 28

  rows.forEach((row, i) => {
    const y = top + i * (bandH + gap)
    ctx.fillStyle = row.hex
    ctx.fillRect(60, y, W - 120, bandH)
    ctx.strokeStyle = '#999999'
    ctx.lineWidth = 2
    ctx.strokeRect(60, y, W - 120, bandH)

    const ink = textColourFor(row.hex)
    ctx.fillStyle = ink
    // The role sits on the right of the name's line; the name and detail stack, centred in the band.
    const hasDetail = showDetail && row.detail
    const blockH = nameSize + (hasDetail ? lineGap + detailSize : 0)
    const nameBase = y + (bandH - blockH) / 2 + nameSize * 0.8
    ctx.font = `600 ${roleSize}px ${font}`
    const role = row.role.toUpperCase()
    const roleW = ctx.measureText(role).width
    ctx.textAlign = 'right'
    ctx.fillText(role, W - 90, nameBase)
    ctx.textAlign = 'left'
    ctx.font = `700 ${nameSize}px ${font}`
    ctx.fillText(fitText(ctx, row.name, W - 180 - roleW - 30), 90, nameBase)
    if (hasDetail) {
      ctx.font = `400 ${detailSize}px ${font}`
      ctx.fillText(fitText(ctx, row.detail, W - 180), 90, nameBase + lineGap + detailSize)
    }
  })

  ctx.fillStyle = '#555555'
  ctx.font = `400 26px ${font}`
  ctx.fillText(fitText(ctx, `${SITE_URL} · screen colours are indicative`, W - 120), 60, H - 80)
  ctx.font = `400 22px ${font}`
  ctx.fillText(fitText(ctx, 'This website was developed using AI software development tools.', W - 120), 60, H - 44)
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
