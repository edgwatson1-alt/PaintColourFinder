// Shares one colour's technical card: the values as text, with a square PNG of the colour.
import { technicalText } from '../domain/colour/technical.js'
import { SITE_URL } from './schemeImage.js'
import { canvasToPng, shareToWhatsApp } from './whatsApp.js'

const SIZE = 1080

/** A square of the colour, with its name on a white strip along the foot. */
export function drawColourSquare(canvas, paint) {
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  const font = 'system-ui, "Segoe UI", Roboto, sans-serif'
  ctx.fillStyle = paint.hex
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, SIZE - 170, SIZE, 170)
  ctx.fillStyle = '#111111'
  ctx.font = `700 52px ${font}`
  ctx.fillText(paint.name, 50, SIZE - 100, SIZE - 100)
  ctx.fillStyle = '#555555'
  ctx.font = `400 34px ${font}`
  ctx.fillText(`${[paint.brandName || paint.brand, paint.code].filter(Boolean).join(' ')} · ${paint.hex.toUpperCase()}`, 50, SIZE - 48, SIZE - 100)
  return canvas
}

const fileName = (paint) => `${paint.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'colour'}.png`

// Shares the text and the PNG together where the phone can; otherwise copies the text and saves the PNG.
// Returns 'shared', 'cancelled' or 'copied'.
export async function shareColourCard(paint, { doc = document, nav = navigator } = {}) {
  const text = technicalText(paint, SITE_URL)
  const canvas = drawColourSquare(doc.createElement('canvas'), paint)
  const blob = await canvasToPng(canvas)
  const file = blob && typeof File !== 'undefined' ? new File([blob], fileName(paint), { type: 'image/png' }) : null
  if (file && nav.canShare?.({ files: [file], text })) {
    try {
      await nav.share({ files: [file], text, title: paint.name })
      return 'shared'
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled'
    }
  }
  await nav.clipboard?.writeText(text).catch(() => {})
  if (blob) {
    const url = URL.createObjectURL(blob)
    const a = doc.createElement('a')
    a.href = url
    a.download = fileName(paint)
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
  return 'copied'
}

// Shares one colour to WhatsApp: the square picture, with its name, brand and number as the message.
export async function shareColourToWhatsApp(paint, deps = {}) {
  const canvas = drawColourSquare((deps.doc || document).createElement('canvas'), paint)
  const brand = [paint.brandName || paint.brand, paint.code].filter(Boolean).join(' ')
  const title = `${paint.name}${brand ? `, ${brand}` : ''}`
  return shareToWhatsApp({ blob: await canvasToPng(canvas), fileName: fileName(paint), title, text: `${title}\n${SITE_URL}` }, deps)
}
