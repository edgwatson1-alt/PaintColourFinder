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

## Mylands, Coat, Edward Bulmer and Zoffany (`build-apc-brand.mjs`)

Added 2026-12-12 as the four best-known UK brands the site was missing. Each is built from one saved allpaintcolours.co.uk listing (`/<brand>/`, all colours on one page, grouped into colour bands):

1. allpaintcolours.co.uk for names, hex and colour band. It shows `#F5F5F0` for colours it has no swatch for; those take the second source's hex, or are left out.
2. interioramore.com/colours/mylands and /colours/coat (`interioramore-<brand>.txt`, via `extract-interioramore.mjs page.html "<Brand>"`) for numbers (`No. 12`, `BH.13`), punctuation and a second hex value. Names only on Interior Amore are left out.

Interior Amore and Swatcher don't list Edward Bulmer or Zoffany, and Brewers refuses automated requests, so those two are single-source for now. Graham & Brown and GoodHome aren't on any of these sites.

```sh
node scripts/colour-data/build-apc-brand.mjs mylands mylands apc-mylands.html file:///<repo>/src/domain/colour/engine.js src/data/brands/mylands.js MYLANDS_ROWS "Mylands" scripts/colour-data/interioramore-mylands.txt interioramore.com
node scripts/colour-data/build-apc-brand.mjs coat coat apc-coat.html file:///<repo>/src/domain/colour/engine.js src/data/brands/coat.js COAT_ROWS "Coat" scripts/colour-data/interioramore-coat.txt interioramore.com
node scripts/colour-data/build-apc-brand.mjs edward-bulmer edward-bulmer apc-edward-bulmer.html file:///<repo>/src/domain/colour/engine.js src/data/brands/edward-bulmer.js EDWARD_BULMER_ROWS "Edward Bulmer"
node scripts/colour-data/build-apc-brand.mjs zoffany zoffany apc-zoffany.html file:///<repo>/src/domain/colour/engine.js src/data/brands/zoffany.js ZOFFANY_ROWS "Zoffany"
```

Last run: Mylands 210 (122 also on Interior Amore; Morning Blue, Pure White and St Martins left out, no swatch anywhere), Coat 164 (162 on both; Mr. Clifton differs by dE00 5.6 and keeps allpaintcolours' value), Edward Bulmer 149, Zoffany 156.

## Cross-checking every brand (`merge-brand.mjs`)

A second pass that works for any brand file. It reads snapshots ("Name|#HEX[|LRV|status]" per line) and:

- matches names ignoring case, accents, punctuation, ™/® and a trailing "No. 189";
- takes the hex two sources agree on (within dE00 1.5); with no agreement it keeps the current value and reports it;
- adds the source's published LRV (7th column) where its hex agrees;
- adds a colour only when two sources list it with agreeing hex and none marks it discontinued.

Snapshot sources (all allow automated access in robots.txt; wait 3 s between requests, 5 s for Crown):

| Snapshot | From | Extractor |
| --- | --- | --- |
| `swatcher-<brand>.txt`, `lick-swatcher.txt` | swatcher.ie/paint-explorer/<slug>?page=N (24 per page; slugs `crown`, `dulux`, `dulux-heritage`, `johnstone`, `farrow-ball`, `little-greene`, `lick`) | `extract-swatcher.mjs <slug> pages…` |
| `interioramore-<brand>.txt` | interioramore.com/colours/<brand> (only the first 300 of a big range; the rest load from /api/, which robots.txt disallows) | `extract-interioramore.mjs page.html "<brand prefix>"` |
| `crownpaints-crown.txt` | crownpaints.com/colour/all-colours?p=1…10 (Crown's own site; crown.co.uk is a parked domain) | `extract-crownpaints.mjs pages…` |

```sh
node scripts/colour-data/merge-brand.mjs src/data/brands/crown.js file:///<repo>/ crownpaints.com=scripts/colour-data/crownpaints-crown.txt swatcher.ie=scripts/colour-data/swatcher-crown.txt interioramore.com=scripts/colour-data/interioramore-crown.txt
```

Last run (2026-12-11):

- **Crown:** all colours agree across Crown's site, Swatcher and Interior Amore; 156 LRVs; Peek-a-boo Blue added. Interior Amore's 40 extra numbered names (e.g. "Absolute Granite No. 189") aren't on Crown's site, so they stay out.
- **Dulux:** 1,083 agree with Swatcher (Dulux + Dulux Heritage) or Interior Amore; 914 LRVs; Green, Honeysuckle and Mulberry Burst disagree with Swatcher and keep their values. Swatcher's 499 unmatched names (mostly trade codes such as `00GY 80069`) are on one source only.
- **Johnstone's:** Swatcher matches all 2,226 exactly (same upstream as allpaintcolours), so it adds LRVs only.
- **Farrow & Ball, Little Greene, Lick:** LRVs from Swatcher (258, 197, 93). Little Greene's Boxington and Brighton disagree with Swatcher and keep their values.
- **Valspar:** Interior Amore's Valspar is the US range, and Swatcher doesn't list Valspar, so there's no second source yet. B&Q (diy.com) answers automated requests with a maintenance page.
