# Paint Colour Finder

Choose a paint colour you like, answer three questions about the room, and get a 60-30-10 room scheme
from UK paint ranges (Dulux, Crown, Johnstone's, Valspar, Farrow & Ball, Little Greene, Lick).
Live at https://edwardwatson.com/PaintColourFinder/.

A free, non-commercial site, built to explore working with AI software development tools.

## Running it

```sh
npm install
npm run dev      # local server with hot reload
npm test         # unit and app tests (vitest + Testing Library)
npm run lint     # oxlint
npm run build    # production build in dist/
```

Pushing to `main` deploys to GitHub Pages. The site is served from `/<repository name>/`
(see `vite.config.js`).

## How the code is organised

The structure follows Martin Fowler's
[Presentation Domain Data Layering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html)
and Juntao Qiu's
[Modularizing React Applications with Established UI Patterns](https://martinfowler.com/articles/modularizing-react-apps.html):
React is only the view. Rules live in plain JavaScript, state in hooks, and components render.

```
src/
  main.jsx           Starts React.
  app/               The shell: App.jsx wires state to pages; header, progress steps, toast, overlays.
  features/          One folder per page or panel. Components, plus hooks only that feature uses.
    colour/            Step 1: search, filters, today's colour.
    room/              Step 2: the room questions.
    scheme/            Step 3: the scheme cards, rework, saving, printing, sharing.
    explore/ wall/     Step 4 (related colours) and the colour wall.
    swatchBook/        Cards and saved schemes.
    inspector/ picker/ The colour details panel and the colour picker.
    settings/ about/
  state/             View-model hooks shared by several pages: the scheme session, brands, the
                     swatch book, tips, toast, routing, overlays, saved-in-browser state.
  domain/            The rules, as pure functions. No React, no storage, no DOM.
    colour/            Colour maths (CIEDE2000, LCh), scheme building, shades, the fan deck.
    paints/            The paint catalogue, search and sort, brand choice.
    scheme/            Scheme roles and order, the session (every edit to a scheme), rework
                       explanations, the saved-schemes list.
    swatchBook/        Cards and piles, today's colour.
    room.js            Room types, window directions, things you're keeping.
  data/              Where data comes from and goes: the paint ranges, browser storage (all keys in
                     storage.js), and which parts of the session are saved (sessionStore.js).
  share/             Talking to the platform: WhatsApp image sharing, sending a photo to an AI tool.
  ui/                Small reusable components and hooks with no app knowledge (icons, tips, swatch
                     card, fan deck, compass, paging, drag to reorder, dialog focus).
  styles/            base.css and app.css.
```

Dependencies point one way: `app` → `features` → `state` → `domain` → `data`. Features don't import
each other; anything two features share goes in `ui/`, `state/` or `domain/`. `ui` can be used by any
component and depends only on `domain`. The one exception is `data`, which uses the domain's colour
maths and empty session to build paint and session objects (a data mapper).

### The rules

- **Components render.** They get data and callbacks through props and don't hold business rules.
  If a component needs to decide something, that decision is a named function in `domain/`.
- **Hooks hold state.** A hook returns state and actions, never JSX. Shared state lives in `state/`;
  state one page needs lives next to that page (for example `features/colour/usePaintSearch.js`).
- **The scheme session changes only through `domain/scheme/session.js`.**
  `useSchemeSession` returns `update(change, ...args)`, and every change is one of that file's pure
  functions: `update(Session.pinRole, 'accent', paint)`, `update(Session.rework)`. To find out why a
  scheme looks the way it does, read the session, then `buildScheme` in `domain/colour/scheme.js`.
- **No hidden storage.** Everything saved in the browser goes through `data/storage.js`, under a key
  listed in `KEYS`. Reset all data removes every key starting `pc-`.
- **Tests sit at each layer.** `tests/unit/` tests the domain directly. `tests/app/` drives the whole
  app through the DOM as a user would, so it doesn't change when the code inside is reorganised.

### Debugging

- Wrong colours in a scheme: `domain/colour/scheme.js` (`buildScheme`, then `placeFixed`,
  `standardTargets` or `wheelTargets`, and `pickFor`). Each card's ? button shows the reason the
  engine recorded.
- A button does the wrong thing: find the component in `features/<page>/`. Its handler calls an
  action passed from `app/App.jsx` or a domain function, which you can test on its own.
- Something isn't remembered after a reload: `data/storage.js` (`KEYS`) and `data/sessionStore.js`.
- Paint data: `data/brands/*.js`, one paint per line. See `scripts/colour-data/README.md`.

The styles in `styles/app.css` have grown by addition and depend on their order. Splitting them by
feature is the next clean-up.
