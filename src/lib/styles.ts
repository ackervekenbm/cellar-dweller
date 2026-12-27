// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

// The styles to choose from in Settings. The colours themselves are in app.css; these
// copies (light, dark) are for the browser's own bar and the pictures in the picker.
export const STYLES = [
  { id: 'cellar', label: 'Cellar', hint: 'Bottle green and wooden shelves', ground: ['#dde4df', '#101814'], accent: ['#1c5a40', '#9ed9b6'] },
  { id: 'brown-cafe', label: 'Brown café', hint: 'Dark wood and burgundy', ground: ['#eadcc6', '#1a0f0b'], accent: ['#7d1f2d', '#f0a3a8'] },
  { id: 'brewhouse', label: 'Brewhouse', hint: 'Copper and steel', ground: ['#e3e6ea', '#12161b'], accent: ['#a24a1e', '#f3ab80'] },
] as const

export type Style = (typeof STYLES)[number]

/** The style with this id, or the standard one. */
export const styleOf = (id: unknown): Style => STYLES.find((s) => s.id === id) ?? STYLES[0]

/** Shows a style right away; the server does the same for the next page, from the cookie. */
export function showStyle({ id, ground }: Style) {
  document.documentElement.dataset.style = id
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.content = ground[meta.media.includes('dark') ? 1 : 0]
  }
}
