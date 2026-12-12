// Sends a picture and a message to WhatsApp (or any app the phone offers).
// Where the phone can share files, the picture goes through its share sheet. Otherwise the picture
// is saved, so it can be attached, and WhatsApp opens with the message.
// Returns 'shared', 'cancelled' or 'fallback'.
export async function shareToWhatsApp({ blob, fileName, title, text }, { doc = document, nav = navigator, win = window } = {}) {
  if (blob && typeof File !== 'undefined') {
    const file = new File([blob], fileName, { type: 'image/png' })
    if (nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file], title, text: title })
        return 'shared'
      } catch (err) {
        if (err?.name === 'AbortError') return 'cancelled'
      }
    }
    const url = URL.createObjectURL(blob)
    const a = doc.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
  win.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  return 'fallback'
}

// A canvas as a PNG blob (or null if the browser can't make one).
export const canvasToPng = (canvas) => new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
