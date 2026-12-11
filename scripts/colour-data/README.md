# Colour data scripts

Brand ranges in `src/data/brands/*.js` are generated, not hand-edited.

## Lick (`src/data/brands/lick.js`)

Sources:

1. lick.com Shopify feed (`/collections/paint/products.json?limit=250`), the authoritative list of names. lick.com rate-limits, so make one request and save it.
2. allpaintcolours.co.uk/lick/<slug>/ for hex values. Some collaboration colours use longer slugs, for example `beige-02-soho-farmhouse`.
3. e-paint.co.uk Lick chart, used to cross-check names (`epaint-lick-names.txt`). Its detail pages refuse automated requests.

Steps:

```sh
curl -s -o feed.json "https://lick.com/collections/paint/products.json?limit=250"
node scripts/colour-data/build-lick.mjs feed.json scripts/colour-data/epaint-lick-names.txt file:///<repo>/src/colour/engine.js crossref.json
node scripts/colour-data/emit-lick.mjs crossref.json file:///<repo>/src/colour/engine.js src/data/brands/lick.js
```

`emit-lick.mjs` flags any colour whose hue doesn't fit its Lick family name. Check every flag by hand.

Second pass, without lick.com (it blocks automated requests; don't use it):

4. swatcher.ie/paint-explorer/lick (5 pages, `?page=N`) and interioramore.com/colours/lick, both listing name and hex. Snapshots: `lick-swatcher.txt` and `lick-interioramore.txt` (`Name|#hex` per line). Both still list Blue 111, which isn't in the lick.com feed (discontinued), so they only vote on hex, never add names.
5. B&Q (diy.com) and Trade Point sell Lick, but answer automated requests with a "site under maintenance" page, so they aren't used.

```sh
node scripts/colour-data/merge-lick.mjs src/data/brands/lick.js scripts/colour-data/lick-swatcher.txt scripts/colour-data/lick-interioramore.txt file:///<repo>/src/domain/colour/engine.js src/data/brands/lick.js
```

Each colour takes the hex at least two sources agree on. Last run (2026-12-11): 12 colours changed (Swatcher and Interior Amore agreed against allpaintcolours, up to dE00 11.3 for Grey 16); no colour had three different values. Purples 01, 03, 05 and 06 agree on all three sites; Purple 02 and 04 appear on none and aren't sold at B&Q, so they look discontinued. Pink 14 and Pink 15 are flagged for a beige hue, but Lick sells them as "plaster pinks" with brown undertones, so the values stand.

## Farrow & Ball (`src/data/brands/farrow-ball.js`)

Sources:

1. farrow-ball.com product sitemap (`/media/sitemap/sitemap_uk_store_product.xml`), the authoritative list of colours. UK URLs look like `/paint/<colour>/<finish>`. robots.txt disallows query strings, so don't crawl paginated listings.
2. allpaintcolours.co.uk/farrow-and-ball/ for hex values and colour bands, all on one page. Its hex values match the swatch CSS on farrow-ball.com.
3. e-paint.co.uk/Farrow-Ball-colour-chart.asp for numbers (including Archive codes such as `No. W9`), an independent RGB value, and punctuation in names (allpaintcolours drops apostrophes).

Numbers missing from e-paint (new colours) come from the farrow-ball.com page title (`fb-official-titles.txt`, one request per colour, no query string). Some new colours have no number.

Steps:

```sh
# 1. Save the sitemap, the allpaintcolours listing and the e-paint chart.
# 2. Pull the colour slugs out of the sitemap:
grep -oE '^https://www\.farrow-ball\.com/paint/[^/]+/[^/]+$' urls.txt | sed -E 's#.*/paint/([^/]+)/.*#\1#' | sort -u > fb-slugs.txt
node scripts/colour-data/build-fb.mjs fb-slugs.txt apc-fb.html ep-fb.html file:///<repo>/src/colour/engine.js fb-crossref.json
node scripts/colour-data/emit-fb.mjs fb-crossref.json scripts/colour-data/fb-official-titles.txt file:///<repo>/src/colour/engine.js src/data/brands/farrow-ball.js
```

`build-fb.mjs` reports names found on only one site and any colour where the two hex values differ by more than dE00 5. Last run: 302 colours, 281 in all three sources, none differing by more than dE00 5.

## Little Greene (`src/data/brands/little-greene.js`)

littlegreene.com sits behind a Cloudflare JavaScript challenge (and asks for a 30-second crawl delay), so its colour pages can't be fetched automatically. Its sitemap only lists inspiration pages.

Sources:

1. Brewers' mirror of the Little Greene colour cards, the most complete list of names and numbers: `https://www.brewers.co.uk/colourcards/little-greene/<card>?page=N` for `colours-of-england` (6 pages), `colour-scales` (5), `archive-collection` (11) and `new-colours-2026` (1). Each page embeds its colours as Livewire JSON (name with number, hex). Brewers asks for a 3-second crawl delay. Save each page as `card-<card>[-pN].html`.
2. allpaintcolours.co.uk/little-greene/ for name and hex (216 colours, all on one page). Its hex values match Brewers' everywhere except 3 colours.
3. e-paint.co.uk/Little-Greene-colour-chart.asp for numbers and an independently measured RGB (305 colours). Its names contain typos, so it's only used to confirm numbers and to settle hex disagreements.

The Brewers Archive card also lists 89 unnumbered names that appear on no other source. They are left out.

```sh
node scripts/colour-data/build-lg.mjs <dir with card-*.html> apc-lg.html ep-lg.html file:///<repo>/src/colour/engine.js src/data/brands/little-greene.js lg-crossref.json
```

Last run: 370 colours. 323 are on two or three sources; 47 Archive colours are only on the Brewers card. 3 hex disagreements were settled by e-paint.
