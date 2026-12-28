// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

const MOST = 48
const WORDS: Record<string, number> = { six: 6, twelve: 12 }

/** How many bottles a listing is for, guessed from its title. 1 when it does not say; the user confirms it. */
export function bottlesIn(title: string): number {
  // Sizes first, or "75cl" and "x 33cl" would count as numbers of bottles.
  const text = title.toLowerCase().replace(/\d+(?:[.,]\d+)?\s*(?:cl|ml|oz|l)\b/g, ' ')
  const found =
    text.match(/(?:\bx|×)\s?(\d{1,2})\s*(?:pack|bottles|btls|flessen)\b/) ?? // "12 x 6 bottles"
    text.match(/(?:^|\(|\bof )(\d{1,2})\s*(?:bottle|btl)\b/) ??
    // Elsewhere not one "bottle": in "Westvleteren 12 bottle" the number is the beer.
    text.match(/(?:^|[^\w.,|#-])(\d{1,2})(?:\s*|-)(?:x\b|×|times\b|(?:pack|bottles|btls|flessen|(?:bottle|btl) (?:lot|case|box|set|pack))\b)/) ??
    text.match(/(?:\bx|×)\s?(\d{1,2})\b(?!\s*[°%])/) ??
    text.match(/\b(six|twelve)[ -]?pack\b/)
  const count = found ? (WORDS[found[1]] ?? Number(found[1])) : 1
  return count >= 1 && count <= MOST ? count : 1
}
