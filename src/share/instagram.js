// Hashtags people use when posting real rooms painted in a colour.
// Instagram has no public embeddable hashtag feed (its Hashtag Search API needs a
// business account, an approved app and a server-held token), so the app links to
// the hashtag pages, and shows individual posts through Instagram's own embed
// script, which needs no token. Posts come from FEATURED_POSTS (curated) or are
// pasted in by the user.

const tagify = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/&/g, 'and').replace(/[^a-z0-9]/g, '')

const BRAND_TAGS = { 'farrow-ball': 'farrowandball', 'little-greene': 'littlegreene', lick: 'lick' }

export function brandTag(paint) {
  return BRAND_TAGS[paint.brand] || tagify(paint.brandName || paint.brand || '')
}

// Most specific first: brand + colour (e.g. #farrowandballelephantsbreath), then the
// colour on its own when it is distinctive enough (#elephantsbreath), then the brand.
export function colourHashtags(paint) {
  const name = tagify(paint.name), brand = brandTag(paint)
  const tags = []
  if (brand && name) tags.push(brand + name)
  // "Beige 09" or "Red" alone would match unrelated posts.
  const distinctive = name.length >= 6 && !/\d/.test(name) && paint.name.trim().includes(' ') || name.length >= 9
  if (name && distinctive) tags.push(name)
  if (brand) tags.push(brand)
  return [...new Set(tags)]
}

export const hashtagUrl = tag => `https://www.instagram.com/explore/tags/${encodeURIComponent(tag)}/`

// Accepts a post, reel or IGTV link (with or without www, query string or
// trailing slash) and returns its canonical form, or null if it is not one.
export function instagramPostUrl(input) {
  let url
  const text = String(input).trim()
  try { url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`) } catch { return null }
  if (!/^https?:$/.test(url.protocol) || !/^(www\.)?instagram\.com$/i.test(url.hostname)) return null
  const m = url.pathname.match(/^\/(?:[A-Za-z0-9._]+\/)?(p|reel|tv)\/([A-Za-z0-9_-]+)\/?$/)
  return m ? `https://www.instagram.com/${m[1]}/${m[2]}/` : null
}
