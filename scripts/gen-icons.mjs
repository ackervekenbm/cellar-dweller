// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

// Writes every app icon and the Telegram bot's picture from the one drawing below: a
// bottle that has lived in the cellar for years, and is not sure it wants to come out.
// Run `npm run icons` after changing the drawing, and commit what it writes to static/.
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const out = (name) => fileURLToPath(new URL(`../static/${name}`, import.meta.url))

const WALL = '#1c5a40'
const DARK = '#0d2a1e'
const GLASS = '#8a4f1d'
const AMBER = '#f2b13c'
const LABEL = '#fbf3df'
const INK = '#20140a'
const WOOD = '#a56a3b'

// Few and thick shapes, so that it still reads at 32 px: a vault, a shelf, and a bottle with a face that would rather stay in.
const drawing = `
  <path d="M66 424V236a190 190 0 0 1 380 0v188Z" fill="${DARK}"/>
  <g stroke="${INK}" stroke-width="14" stroke-linejoin="round">
    <path d="M216 112h80v66c0 44 60 58 60 128v100q0 18-18 18H174q-18 0-18-18V306c0-70 60-84 60-128Z" fill="${GLASS}"/>
    <path d="M206 74h100l10 48H196Z" fill="${AMBER}"/>
    <path d="M156 268h200v120H156Z" fill="${LABEL}"/>
  </g>
  <path d="M228 76v40M256 76v40M284 76v40" stroke="${INK}" stroke-width="8"/>
  <g fill="none" stroke="${INK}" stroke-linecap="round">
    <path d="M190 298l42 4M322 284l-42 12" stroke-width="16"/>
    <path d="M230 362q30-12 54-4" stroke-width="13"/>
  </g>
  <g fill="${INK}"><circle cx="214" cy="326" r="16"/><circle cx="298" cy="326" r="16"/></g>
  <g fill="#fff"><circle cx="220" cy="320" r="5"/><circle cx="304" cy="320" r="5"/></g>
  <rect x="42" y="420" width="428" height="38" rx="8" fill="${WOOD}" stroke="${INK}" stroke-width="12"/>`

const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${body}\n</svg>\n`
const tile = (rx, scale) =>
  svg(`
  <rect width="512" height="512" rx="${rx}" fill="${WALL}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -252)">${drawing}
  </g>`)

const rounded = tile(112, 1)
// Full-bleed, with the drawing inside the circle that phones and Telegram may cut out.
const square = tile(0, 0.72)

await mkdir(out('icons'), { recursive: true })
await writeFile(out('favicon.svg'), rounded)
const png = (source, size, name) => sharp(Buffer.from(source)).resize(size, size).png().toFile(out(name))
await png(rounded, 192, 'icons/icon-192.png')
await png(rounded, 512, 'icons/icon-512.png')
await png(square, 512, 'icons/icon-512-maskable.png')
await png(tile(0, 0.9), 180, 'apple-touch-icon.png')
await png(tile(0, 0.78), 512, 'icons/bot-picture.png')
console.log('wrote favicon.svg, apple-touch-icon.png, icons/icon-192.png, icon-512.png, icon-512-maskable.png, bot-picture.png')
