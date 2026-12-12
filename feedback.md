# Feedback tracker

Feedback from the "Paint colour finder feedback" email (11 Dec 2026), turned into prompts.
Each is done one at a time, then committed and pushed. Ticked items are done, with the commit.

## From the email

1. [x] **Swap the view toggle order.** On the colour page, the Search / Fan deck toggle should read the other way round (Fan deck first, then Search).
2. [x] **Settings: remove the swatch surround colour choice.** Take the choice out of Settings and always use the default surround.
3. [x] **Rename "Swatch book" to "Swatches".** Everywhere the user sees it: nav, page title, buttons, tips, About, tests.
4. [x] **Fan deck: open the card for your colour.** Clicking "Your colour" on the fan deck opens the full colour card (the inspector), like everywhere else in the app.
5. [x] **Reorder piles.** Piles of cards in Swatches can be moved up and down: up and down buttons on each pile, and Move pile up / down in its ⋯ menu.
6. [x] **Print / PDF fits one A4 sheet.** "Print / Save as PDF" always gives a single A4 page, never two.
7. [x] **Explore page in the top nav.** Add "Explore" next to Swatches: the fan deck / search part of step 1, on its own page, without the wizard steps.

## Carried over from earlier requests

8. [x] **Colour data: Dulux, Crown, Johnstone's, Valspar.** Done: Crown checked against Crown's own site (1 colour added); Dulux and Johnstone's cross-checked; published LRVs added for every brand except Valspar (no second UK source found). See scripts/colour-data/README.md.
9. [x] **Agreed design suggestions (lists 6 and 7).** Except font size increases and renaming beyond item 3. One commit per suggestion, smallest first:
   1. [x] **"Settings" next to the cog on phones** (7.8). Show the word, not just the icon.
   2. [x] **Plain British copy** (6.10). No "Got it", fewer exclamation marks, plain wording in tips, toasts and buttons.
   3. [x] **The bottom bar never covers content** (7.5). On the scheme page it hides the compass; add room underneath so nothing sits behind it.
   4. [x] **No pill badges** (6.4). "STEP 1", "SAVED IN THIS BROWSER" and the like become small grey labels.
   5. [x] **Hairline borders, no hard offset shadows** (6.1). 1px lines; drop the 3px solid shadows.
   6. [x] **Rectangular buttons** (6.2). 2–4px corners; secondary actions as underlined text links.
   7. [x] **A classic book serif for headings** (6.3). Sentence case, replacing Cooper Black.
   8. [x] **No glyph icons; a wordmark logo** (6.9). Drop ⌕ ◔ ↻ ▲ from buttons; the logo becomes the name with a small drip mark.
   9. [x] **One tip at a time, as a line of help text** (6.6, 7.4). Tip bubbles become one plain line under the heading.
   10. [x] **Classic text nav and a footer with columns** (6.7). Footer: About, Finishes, Privacy, Contact.
   11. [x] **A one-sentence scheme summary, with big Save and Share** (7.7). Keep the existing button names (e.g. "Share on WhatsApp").
   12. [x] **Plain colour cards** (6.5, 7.2). Square swatches in a tight grid, name and number underneath, no card frame; tap the colour to open it; Tune, Compare and Take a card move into the details panel.
   13. [x] **Scheme tiles: tap for a short choice** (7.3). Tapping a tile offers Change colour / Lighter or darker / Keep this one. Preview and Tune stay to the right of the colour, as asked earlier.
   14. [x] **One starting question** (7.1). "What colour are you thinking of?" with a big search box and colour-family tiles; today's colour, the fan deck, filters and sort go under "More options".
   15. [x] **One room question per screen, with an obvious Skip** (7.6).
   16. [x] ~~**Room photographs** (6.8).~~ Dropped: no room photographs (12 Dec 2026).

## Later replies in the same email thread (11 Dec 2026, 17:45–18:56)

10. [x] **More replies to the feedback email.** One commit each, in this order:
   1. [x] **Version numbers and "What's new?"** Raise the version by 0.01 with every change (1.99 → 2.00). Settings gets a "What's new?" section with a scrollable list of versions.
   2. [x] **Remove the 60-30-10 note.** Take "This is a 60-30-10 proportion guide. It is a convention, not an empirical rule." off the scheme page and anywhere else it appears.
   3. [x] **Footer wording.** "Data notice: …" becomes "Practical tip: screen colours are indicative, once you find colours you like, get the real samples and try them in the room, to see how they react to the light. This web app was developed using AI software development tools."
   4. [x] **"Take a card" becomes "Take card"** everywhere.
   5. [x] **Remove the expert mode toggle** from Settings.
   6. [x] **Tune windows and woodwork** like any other colour.
   7. [x] **The colour bar on desktop too.** Show the full colour strip below the Rework button, as on phones.
   8. [x] **Scheme tiles on desktop: buttons behind a menu.** The buttons on top of the colours look messy; put them all behind a menu button the user opens.
   9. [x] **Clicking the page closes the colour details sidebar** on desktop, giving the page full focus.
   10. [x] **Pages with the fan deck start at the fan.** Scroll so the fan is in view when the page opens.
   11. [x] **Find similar scrolls into view.** Show as much of the similar colours as possible.
   12. [x] **A better phone logo.** The same drip, with the words stacked neatly beside it.

## Later replies in the same email thread (12 Dec 2026)

11. [x] **More replies to the feedback email.** One commit each:
   1. [x] **Farrow & Ball paints "have gone".** Every Farrow & Ball name in every past commit is still in the data (all 302 load, and the live site has them), so nothing had been deleted; the likely cause is Farrow & Ball being unticked under Settings → Your brands, or a brand filter. Searched other sources for more names: swatcher.ie, allpaintcolours.co.uk, colors.watch and Splat. Added the one new name found (Scotch Blue).
   2. [x] **Remove the compare feature.** The Compare button in colour details and the swatch book card menu, and the compare tray, are gone.
   3. [x] **Add the top 4 UK brands that are missing.** Added Mylands, Coat, Edward Bulmer and Zoffany (679 colours), from allpaintcolours.co.uk, cross-checked against Interior Amore for Mylands and Coat. Returning visitors get new brands switched on automatically.

## Later replies in the same email thread (12 Dec 2026, 08:56–09:01)

12. [ ] **More replies to the feedback email.** One commit each:
   1. [x] **Examples start with Tetradic.** "See an example" and "Get another example" always open on the Tetradic colour-wheel method; Rework then carries on round the wheel.
   2. [x] **Remove every "developed using AI software development tools" line.** It appears in several places; take them all out.
   3. [x] **Review what makes it seem like an AI tool.** Code and spec review, written to a findings .md with a simple Y / N column for each finding; the file goes in .gitignore. Done: `code-review-findings.md`, 19 findings waiting for Y / N.
