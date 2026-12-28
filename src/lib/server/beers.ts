// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import raw from './beers.json?raw' // as text: TypeScript would take minutes over the type of so many rows

export interface Beer {
  name: string
  brewery: string
  style: string
  abv: number | null
  untappd: number | null
}

type Row = [name: string, brewery: string, style: string, abv: number | null, untappd: number | null]
let index: { beer: Beer; words: string[]; text: string }[] | undefined

/** Without accents, capitals or punctuation, and with one spelling of geuze. */
export const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/gueuze/g, 'geuze').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

// Said on a label, but often not in the name.
const FILLER = new Set(['bier', 'beer', 'biere', 'trappist', 'trappistes', 'trappiste', 'brouwerij', 'brasserie', 'brewery', 'abdij', 'de', 'the', 'van', 'en'])

/** Known beers with every word of `query` in their name or brewery, the closest first. */
export function searchBeers(query: string, most = 8): Beer[] {
  index ??= (JSON.parse(raw) as Row[]).map(([name, brewery, style, abv, untappd]) => {
    const text = plain(name)
    return { beer: { name, brewery, style, abv, untappd }, words: [...text.split(' '), ...plain(brewery).split(' ')], text }
  })
  const asked = plain(query)
  if (asked.length < 2) return []
  const words = asked.split(' ').filter((word) => !FILLER.has(word))
  if (!words.length) words.push(...asked.split(' '))
  const hits: { beer: Beer; score: number }[] = []
  for (const { beer, words: known, text } of index) {
    // The start of a word is enough while typing, except for a number: 1 is not 12.
    if (!words.every((word) => known.some((k) => (/^\d+$/.test(word) ? k === word : k.startsWith(word))))) continue
    // Lower is better: an exact name, then one that starts like it, then a short one, then one with known facts.
    const score = (text === asked ? 0 : text.startsWith(words[0]) ? 100 : 200) + text.length + (beer.abv === null ? 20 : 0)
    hits.push({ beer, score })
  }
  return hits.sort((a, b) => a.score - b.score).slice(0, most).map((hit) => hit.beer)
}
