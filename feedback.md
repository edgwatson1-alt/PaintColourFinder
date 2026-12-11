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
9. [ ] **Agreed design suggestions (lists 6 and 7).** Except font size increases and renaming beyond item 3. One commit per suggestion. Room photos need a source: ask first.
