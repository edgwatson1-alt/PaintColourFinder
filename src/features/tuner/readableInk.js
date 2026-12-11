// Dark or white text, whichever reads better on a paint colour.
export function readableInk(hex) {
  const n = parseInt(hex.slice(1), 16)
  const light = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)
  return light > 150 ? '#1c1c1c' : '#fff'
}
