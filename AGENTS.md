# Cellar Dweller

A self-hosted **beer cellar** app: what to drink next, and what it is worth. One
SvelteKit 3 (Svelte 5, TypeScript) package: pages and endpoints in
`src/routes/`, pure logic in `src/lib/cellar/`, server code (SQLite through
better-sqlite3, other sites) in `src/lib/server/`.

## Verify every change

```bash
npm run build && npm test   # typecheck, lint, app build, then vitest
```

## Always

- Create a GitHub issue before starting work; one issue, one branch, one PR.
- Never push to `main`, and merge your own PR only when the maintainer asks.
- Update the README and these docs in the same PR as the change they describe.
- Never commit plans, specs, mockups or working screenshots.
- **Private data:** never commit databases, photos of a real home, `.env` files,
  API keys or tokens. `.gitignore` covers `data/`, `*.db*` and `.env*` (all but
  `.env.example`); keep it that way. Tests and fixtures use made-up beers only,
  never a copy of a real listing or page (`beers.json` holds public facts from
  Wikidata).

## Code

- SvelteKit 3 is newer than most examples: check
  `https://svelte.dev/docs/kit/<page>/llms.txt` before using an API. The adapter
  and compiler options are in `vite.config.ts` (there is no `svelte.config.js`).
- Import from `src/lib/` as `#lib/...`, with the file extension
  (`#lib/cellar/dates.ts`).
- **Database:** raise `SCHEMA_VERSION` with every schema change after the first
  release; an older build refuses a newer database. Routes and hooks call `getDb()` from
  `#lib/server/db.ts`, inside the request or function, never at the top of a module (a build must not create
  a database). `init` in `src/hooks.server.ts` opens it at startup. Tables go in
  `SCHEMA` in that file. Tests open their own with `testDb()`
  from `#lib/server/testing.ts`.
- Dates are local `YYYY-MM-DD` strings in `TZ`: routes get today's from
  `localToday()` in `#lib/server/env.ts` (`timeZone()` has the
  default); `#lib/cellar/dates.ts` adds days and writes
  dates out.
- **Bottles:** `#lib/server/bottles.ts` has one zod schema for add and edit. An
  entry is one beer, size, year and date, with a count. `drinkOne` needs the
  count its page showed and changes nothing when that is out of date;
  `updateBottle` then leaves the count alone if the Edit form did. Deleting only
  marks an entry; `init` removes it for good a day later.
- **When to drink:** `#lib/cellar/ageing.ts`. `canAge` and `drinkBy` are null
  until somebody chooses; what is suggested is computed and never stored, so it
  can't overwrite a choice.
- **Photos:** `#lib/server/photos.ts`, one JPEG per entry at
  `<DATA_DIR>/photos/<id>.jpg`, at most 3 MB. `PhotoInput.svelte` shrinks them in
  the browser (which also strips location data); the server only checks size and
  magic bytes. `BottleArt.svelte` shows one, or draws the bottle.
- **Known beers:** `src/lib/server/beers.json`, written by `npm run beers` from
  Wikidata and imported as text (`?raw`), as TypeScript is slow on its type.
- **Barcodes:** read in the browser from a photo (`#lib/readBarcode.ts`), which
  also works over plain http, unlike a live camera. `GET /lookup/barcode` asks
  your own bottles, Open Food Facts and Bierloods22, in that order; the shop only
  counts for the very same barcode.
- **Prices:** `#lib/server/prices.ts`. Searched only when somebody presses the
  button, never on a load or a hover, and never two searches at once at one site.
  A page that is not recognised must fail and be named, never read as "nothing
  found". The app never averages: a person picks the listing. These sites have no
  official API, so store only the price, source, link and date.
- Every request to another site, but the Telegram message, goes through `get` in `#lib/server/web.ts`: a
  timeout, and a user agent that says nothing about who runs the app.
- **Pasted AI answers:** `#lib/cellar/paste.ts` reads them in the browser and only
  fills the form. The app never calls an AI.
- **Untappd:** links only. Its API terms forbid storing its data for more than a
  day and building a beer database from it.
- **Monthly message:** `#lib/server/digest.ts`, started by `init`. A minute timer
  sends one Telegram message on the 1st, from `REMINDER_HOUR` on; the month is
  stored once Telegram accepted it or nothing was due, and a failure is retried
  after 10 minutes. A bad `REMINDER_HOUR` or `TZ` stops the app at start. Plain
  text, no parse mode. The address holds the token: log only the status number
  and Telegram's `description`.
- Forms work without JavaScript (finding a beer is the exception);
  `SaveForm.svelte` puts `enhance` on top: a second tap is ignored while the
  first is saved, and a failed save keeps the page and what was typed. Its answer
  can get lost after the server saved, so sending a form again must be safe
  (`seen` for a drink, `key` for a new bottle). Only a
  success reloads the page's data, so an out of date tap is not a `fail`.
- After a form with `enhance` is answered or refused, `focusOn` from
  `#lib/focusOn.ts` puts the focus on the message. `role="status"` wrappers are
  always in the page, also when empty.
- **Look:** `src/app.css` holds the custom properties (light, and dark following
  the device) and the shared classes `card`, `notice`, `main` (the one main
  button), `alone` (a link outside a sentence), `quiet`,
  `tag`, `row`, `head` (a title with a button) and `narrow`; the rest is in
  component styles.
  Phone first: text contrast at least 4.5, targets at least 44 px, motion only
  under `prefers-reduced-motion: no-preference`, nothing behind the bottom bar
  (`--bar`) or the status bar (`--top`, with room for the band iOS 26 blurs in the home screen app). Titles, buttons and amounts are in Bitter, shipped in
  `src/lib/fonts/`; reading text is in the device's own font. No external fonts, scripts or CSS library, no service worker.
- **Styles:** each style from Settings is a `:root[data-style='…']` block in `src/app.css` with `light-dark()`
  colours, listed in `#lib/styles.ts`; Cellar is the plain `:root`. `StylePicker` is in Settings, and on the first page for a new user. The choice is a cookie per browser, which
  `src/hooks.server.ts` writes into the page. `src/lib/styles.test.ts` checks the contrast: a new colour that
  carries text goes in there. Never let the main colour look like `--danger`, also for colour-blind people.
- Words and amounts shown on more than one page come from `#lib/show.ts`.
- Settings are environment variables, read with `env()` from
  `#lib/server/env.ts`: `DATA_DIR` (default `./data`), `TZ` (default
  `Europe/Brussels`), `ORIGIN` (the app's address), `TELEGRAM_BOT_TOKEN` and
  `TELEGRAM_CHAT_ID` (without both there is no monthly message), `REMINDER_HOUR`
  (0 to 23, default 9).
- **Settings page:** has the style picker and the value that marks a bottle, shows which optional settings are there, never their values, and
  the build: `define` in `vite.config.ts` puts `COMMIT_SHA`, `BUILD_TIME` and
  `GITHUB_REPOSITORY` in; without them it says "development build".
- A new setting goes in `docker-compose.yml`, `.env.example`, the OMV guide and
  `docs/deploy/operations.md` too.
- There is no login, so `handle` in `src/hooks.server.ts` answers only to
  `localhost`, IP addresses and the host name in `ORIGIN` (DNS rebinding).
- SvelteKit refuses form posts from any address but `ORIGIN`, so the root layout
  shows a notice with a link there when the browser is at another one. No
  redirect: behind a proxy that does not pass `Host` it would never end.

## Copyright headers

The licence is AGPL-3.0-or-later (`LICENSE`). Every tracked `.ts`, `.js`, `.mjs`,
`.css` and `.svelte` file starts with

```ts
// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later
```

(a `/* … */` block in CSS, `<!-- … -->` in Svelte, after a shebang in scripts).
`npm run lint` runs `scripts/check-headers.mjs`, which fails on a tracked file
without it; `node scripts/check-headers.mjs --fix` adds it (files are checked
once `git add`ed).

## Read before you work on

- Issues, branches, commits, PRs: [docs/agents/git-workflow.md](docs/agents/git-workflow.md)
- README, docs, plans, banner, screenshots: [docs/agents/documentation.md](docs/agents/documentation.md)
- Scripts, dependencies, tests, CI, Docker, deployment: [docs/agents/build-and-release.md](docs/agents/build-and-release.md)
