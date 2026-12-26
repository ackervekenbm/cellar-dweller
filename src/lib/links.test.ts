// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from 'vitest'
import { elsewhere, searchName } from './links.ts'

test('links straight to a known beer, and searches for another', () => {
  const beer = { name: 'Kriek & Co', brewery: 'Voorbeeld', untappd: null }
  expect(elsewhere({ ...beer, untappd: 851 }).untappd).toBe('https://untappd.com/beer/851')
  expect(elsewhere(beer).untappd).toBe('https://untappd.com/search?q=Voorbeeld+Kriek+%26+Co')
})
test.each([
  ['Lou Pepe', 'Brouwerij Cantillon', 'Cantillon Lou Pepe'],
  ['Trappist Westvleteren 12', 'Brouwerij De Sint-Sixtusabdij van Westvleteren', 'Westvleteren 12'],
  ['Voorbeeld Kriek', 'voorbeeld', 'Voorbeeld Kriek'],
  ['Trappist', '', 'Trappist'],
])('%s of %s is searched as %s', (name, brewery, query) => {
  expect(searchName({ name, brewery })).toBe(query)
})
