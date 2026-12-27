<h1 align="center">
  <img src="docs/banner.png" width="860" alt="Cellar Dweller: knows the beer in your cellar, what to drink next, and which bottle is worth a look before you open it">
</h1>

<p align="center">
  Knows the beer in your cellar: what to drink next, and which bottle is worth a look before you open it.
</p>

<p align="center">
  <a href="https://github.com/ackervekenbm/cellar-dweller/actions/workflows/ci.yml"><img src="https://github.com/ackervekenbm/cellar-dweller/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://github.com/ackervekenbm/cellar-dweller/actions/workflows/docker-build.yml"><img src="https://github.com/ackervekenbm/cellar-dweller/actions/workflows/docker-build.yml/badge.svg?branch=main" alt="Docker image"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0--or--later-blue" alt="License: AGPL-3.0-or-later"></a>
  <a href="https://github.com/ackervekenbm/cellar-dweller/pkgs/container/cellar-dweller"><img src="https://img.shields.io/badge/image-ghcr.io-2496ED?logo=docker&logoColor=white" alt="Image on GHCR"></a>
</p>

You buy a nice bottle, put it in the basement for a special day, and find it back
three years after its date. Or you open it on a Tuesday, and hear later what
collectors pay for it. Cellar Dweller remembers what is down there, tells you
what to drink first, and marks the few bottles that are really worth something.

It runs in one small container on a Raspberry Pi or any other box at home.

> **This is the first version.** It has been checked in Chromium only, not yet on
> a real phone, and the Telegram message has not been tried for real. The price
> search reads the public pages of other sites, so it can break when they change.
> [Tell me](https://github.com/ackervekenbm/cellar-dweller/issues) what breaks.

*Every screenshot shows made-up beers.*

## Highlights

- 🍺 **What to drink next.** The bottle that can wait the least is on top.
- 🕰️ **It knows what can age.** A pale ale has to go before its date; a geuze or a quadrupel gets a few years more. You always have the last word.
- 📷 **Scan the barcode.** Take a photo of it and most of the form is filled in, also over plain http.
- 🔎 **22,000 beers built in.** Type a few letters and pick yours, from [Wikidata](https://www.wikidata.org).
- 💶 **What is it worth?** One tap searches what collectors paid and ask on [MyBeerCollectibles](https://www.mybeercollectibles.com), and two Belgian and Dutch beer shops. You pick the match; it never guesses a price for you.
- ⭐ **Worth a look before you open it.** Bottles above an amount you choose get a mark.
- 🥂 **Drank one.** One tap takes it off the shelf, with a rating and a note if you like, and an **Undo**.
- 🔗 **Ratings a tap away.** Links to the beer on [Untappd](https://untappd.com) and to auctions on Catawiki.
- 📨 **One message a month.** A Telegram bot of your own says what wants drinking (optional).
- 🎨 **Three styles.** Cellar, Brown café or Brewhouse, each in light and dark. A new user can pick one on the first screen, and change it later in **Settings**.
- 🍓 **Runs on a Raspberry Pi.** One small container for `amd64` and `arm64`.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/drink-next-phone.png" width="205" alt="The Drink next page on a phone: bottles on shelves, the first one past its date"><br><sub>Drink next</sub></td>
    <td align="center"><img src="docs/screenshots/bottle-phone.png" width="205" alt="One bottle on a phone: a 2017 geuze that can wait, with its value"><br><sub>One bottle</sub></td>
    <td align="center"><img src="docs/screenshots/bottles-phone-dark.png" width="205" alt="All bottles on a phone in dark mode, with how many there are and their known value"><br><sub>All bottles, dark mode</sub></td>
    <td align="center"><img src="docs/screenshots/add-phone.png" width="205" alt="Adding a bottle on a phone: a scan button, and the form below it"><br><sub>Add a bottle</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/style-brown-cafe.png" width="205" alt="The Drink next page on a phone in the Brown café style"><br><sub>Brown café</sub></td>
    <td align="center"><img src="docs/screenshots/style-brown-cafe-dark.png" width="205" alt="All bottles on a phone in the Brown café style in dark mode"><br><sub>Brown café, dark</sub></td>
    <td align="center"><img src="docs/screenshots/style-brewhouse.png" width="205" alt="The Drink next page on a phone in the Brewhouse style"><br><sub>Brewhouse</sub></td>
    <td align="center"><img src="docs/screenshots/style-brewhouse-dark.png" width="205" alt="All bottles on a phone in the Brewhouse style in dark mode"><br><sub>Brewhouse, dark</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/drink-next-desktop.png" width="900" alt="The Drink next page on a desktop, with bottles on wooden shelves">
</p>

## Quick start

You need **Docker**. No accounts or keys.

```bash
mkdir cellar-dweller && cd cellar-dweller
curl -O https://raw.githubusercontent.com/ackervekenbm/cellar-dweller/main/docker-compose.yml
curl -o .env https://raw.githubusercontent.com/ackervekenbm/cellar-dweller/main/.env.example
```

Open `.env` and set two things:

- `ORIGIN`: **the exact address you will type in your browser**, for example
  `http://<server-ip>:8188` to use it from your phone. Cellar Dweller refuses to
  save anything when it is opened at another address. Leave it on
  `http://localhost:8188` if you only use it on the computer it runs on.
- `TZ`: your time zone, so that "today" is your today.

```bash
docker compose up -d
```

Open the address you set, and add your first bottle. Updating is
`docker compose pull && docker compose up -d`; your bottles stay in the
`cellar-dweller-data` volume. For other setups, see [Deployment](#deployment).

## Features in detail

<details>
<summary><strong>Adding a bottle</strong></summary>

- **Scan the barcode**: it takes a photo and reads the bars on your phone. The number is looked up among your own bottles, then at [Open Food Facts](https://world.openfoodfacts.org), then at the shop Bierloods22.
- **Or type the name** and tap a suggestion. That fills in the brewery, style and strength, and often links the beer to its page on Untappd.
- **Nobody knows it?** Fill it in by hand, or copy a ready-made question into any AI chat and paste the reply back. Cellar Dweller never calls an AI itself.
- Only a name and a number of bottles are needed. The best-before date is what makes it useful.
- One entry is one beer of one size, year and date. For another year, use **Add another year or size**.

</details>

<details>
<summary><strong>When to drink it</strong></summary>

- Lambic, geuze, kriek, quadrupel, barley wine, imperial stout and old ale **can age**, and so can most beers from 8%. IPAs can't, however strong they are.
- A beer that can age gets three years on top of the date on its label. Any other beer has to be drunk before that date.
- These are rules of thumb. On each bottle you can say that it can or can't age, or choose the date yourself; that is never overwritten.
- "Past its date" says nothing about safety: beer rarely goes bad, it only tastes less good.

</details>

<details>
<summary><strong>What it is worth</strong></summary>

1. On a bottle, tap **Check price**, change the words if you like, and search. It can take half a minute.
2. You see what collectors **paid** and **ask** on MyBeerCollectibles, and prices at Belgian Beer Factory and Bierloods22.
3. Tap **Use this** at the one that matches. Check the number of bottles first: a listing is often for six. Dollars become euros at the European Central Bank's rate.

Or type in a value yourself, for example from an auction on Catawiki.

A price is a clue, not a promise: shipping is not in it, sold listings don't say
when they were sold, and buyers there are often American. The value from which a
bottle gets its mark is on the **Settings** page (€25 to begin with).

</details>

<details>
<summary><strong>The monthly message: your Telegram bot</strong></summary>

1. In Telegram, open [@BotFather](https://t.me/BotFather), send `/newbot` and follow the questions. It gives you a **token**. Treat it like a password.
2. Put it in `.env` as `TELEGRAM_BOT_TOKEN=...`, without quotes.
3. Open your new bot in Telegram, press **Start** and send it any message.
4. Ask Telegram for your **chat id**. In a terminal on any computer (bash or zsh), run:

   ```bash
   printf 'Token: '; read -rs T; echo; curl -sS -K - <<< "url = \"https://api.telegram.org/bot$T/getUpdates?timeout=50\"" | grep -oE '"chat":\{"id":-?[0-9]+|"description":"[^"]*"|"result":\[\]'; unset T
   ```

   Paste the whole token, with the number and the colon at its start; nothing
   shows while you paste. Then send your bot a **new** message: the command waits
   up to 50 seconds for it. Copy the number after `"chat":{"id":`, with the minus
   sign if there is one (a group).

   - `"result":[]`: no message reached this bot. Run it again and send another.
     Still nothing? The token may belong to another bot: copy it again from BotFather.
   - `Unauthorized` or `Not Found`: the token is wrong or incomplete.

   Typed this way, the token stays out of your shell history. Don't paste it into
   a browser's address bar, and don't use a "what is my id" bot.
5. Put the number in `.env` as `TELEGRAM_CHAT_ID=...` and run `docker compose up -d`.

On the 1st of the month, at `REMINDER_HOUR` (9 by default), it lists what is past
its date or gets there within 60 days, with how many you have and where they
are. Nothing due, no message. The month in which you first start the app is
skipped. If you like, give the bot the Cellar Dweller face: send BotFather
`/setuserpic` and [this picture](static/icons/bot-picture.png).

</details>

<details>
<summary><strong>On your phone's home screen</strong></summary>

Open Cellar Dweller on your phone. On an iPhone, tap **Share** in Safari, then **Add
to Home Screen**. On Android, open the browser menu and choose **Add to Home
screen** (over plain `http`) or **Install app** (over HTTPS). It gets its own
icon.

</details>

## Where your data lives

Everything is in one folder on your server (`/app/data` in the container): a
SQLite file, `cellar-dweller.db`, and your label pictures in `photos/`.
To back it up, [stop the app and copy the whole folder](docs/deploy/operations.md#backups):
while it runs, recent changes can sit in `cellar-dweller.db-wal`. The browser
shrinks a photo before sending it, which also removes its location data (with
JavaScript off, the photo is stored as it is).

## What leaves your home

No telemetry, no analytics, no third-party fonts or scripts. Your server only
calls another site when you ask for something:

- **Scanning** sends the barcode number (never the photo) to Open Food Facts, and
  to Bierloods22 if it is unknown there.
- **Search prices** sends your search words to MyBeerCollectibles, Belgian Beer
  Factory and Bierloods22. Saving a price in dollars asks
  [Frankfurter](https://frankfurter.dev) for the exchange rate.
- **Telegram** gets the monthly message, if you set it up: names, numbers, places,
  dates, and your `ORIGIN` address.

There is **no login**, so keep Cellar Dweller on your home network or a private
VPN, and never forward a port to it from the internet. It answers to `localhost`,
IP addresses and the host name in `ORIGIN`.

## Deployment

Pick a route in [docs/deploy/](docs/deploy/README.md):

| Route | Guide |
|---|---|
| **Prebuilt image** with Docker Compose (start here) | [docker-image.md](docs/deploy/docker-image.md) |
| **OpenMediaVault** with its Compose plugin | [openmediavault.md](docs/deploy/openmediavault.md) |
| **Docker**, built from a checkout | [from-source-docker.md](docs/deploy/from-source-docker.md) |
| **Bare Node** with systemd | [from-source-node.md](docs/deploy/from-source-node.md) |

Settings, updating, rollback and backups are in [operations.md](docs/deploy/operations.md); HTTPS behind a reverse proxy in [https.md](docs/deploy/https.md); fixes in [troubleshooting.md](docs/deploy/troubleshooting.md).

## Development

You need Node 22.17 or newer.

```bash
npm install
npm run seed -- data        # optional: made-up beers in an empty ./data
npm run dev                 # http://localhost:5188
```

```bash
npm run build               # type-check, lint, app build
npm test                    # unit tests
npm run beers               # refresh the list of known beers from Wikidata
npm run icons               # redraw the icons from scripts/gen-icons.mjs
```

The banner and screenshots come from `scripts/banner.mjs` and
`scripts/screenshots.mjs` (Playwright is installed for the run, not as a
dependency).

<details>
<summary><strong>Project structure</strong></summary>

```
src/
├── routes/          pages and endpoints (SvelteKit)
└── lib/
    ├── cellar/      dates, ageing, reading listings and replies: pure logic
    ├── server/      SQLite, photos, known beers, barcodes, prices, Telegram
    └── components/  what the pages share
scripts/             beer list, demo beers, icons, README banner and screenshots
static/              logo and app icons
docs/                deployment guides, README banner and screenshots
```

Tech stack: SvelteKit 3 · Svelte 5 · TypeScript · SQLite (better-sqlite3) ·
zod · zxing-wasm · Vitest. Conventions are in [AGENTS.md](AGENTS.md) and the
files it links to.

</details>

## Contributing

Issues and pull requests are welcome. Every change starts with an issue and
lands as one pull request with `Fixes #<n>`; `npm run build && npm test` must
pass, and the README and docs change in the same pull request when what they
describe changes. The details are in
[docs/agents/git-workflow.md](docs/agents/git-workflow.md). Security problems:
see [SECURITY.md](SECURITY.md).

## License

Cellar Dweller is free software under the
[GNU Affero General Public License v3.0 or later](LICENSE). Its lettering,
[Bitter](https://github.com/solmatas/BitterPro), has the
[SIL Open Font License](src/lib/fonts/OFL.txt). The list of beers comes from
[Wikidata](https://www.wikidata.org) (CC0), and barcodes are looked up in
[Open Food Facts](https://world.openfoodfacts.org) (ODbL). Cellar Dweller has no
ties with any of the sites it searches or links to. Drink with care.
