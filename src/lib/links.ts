// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Bottle } from './server/bottles.ts'

const beerName = ({ name, brewery }: Pick<Bottle, 'name' | 'brewery'>) =>
  brewery && !name.toLowerCase().includes(brewery.toLowerCase()) ? `${brewery} ${name}` : name

const GENERIC = /\b(brouwerij|brasserie|brewery|brewing|geuzestekerij|bieren|de sint-sixtusabdij van|abdij van|trappist(es)?)\s+/gi

/** What to search other sites for: they want every word, and nobody lists a beer as "Brouwerij X". */
export const searchName = (bottle: Pick<Bottle, 'name' | 'brewery'>) => {
  const [name, brewery] = [bottle.name, bottle.brewery].map((text) => `${text} `.replace(GENERIC, '').trim())
  return beerName({ name: name || bottle.name, brewery })
}

const search = (address: string, key: string, beer: string) => `${address}?${new URLSearchParams({ [key]: beer })}`

/** Pages about this beer on other sites, for the reader to open. */
export const elsewhere = (bottle: Pick<Bottle, 'name' | 'brewery' | 'untappd'>) => ({
  untappd: bottle.untappd
    ? `https://untappd.com/beer/${bottle.untappd}`
    : search('https://untappd.com/search', 'q', searchName(bottle)),
  catawiki: search('https://www.catawiki.com/en/s', 'q', searchName(bottle)),
  whalez: 'https://www.belgianwhalez.com/shop',
})
