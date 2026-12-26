// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from 'vitest'
import { searchBeers } from './beers.ts'

const names = (query: string) => searchBeers(query).map((beer) => beer.name)

test('finds a beer however it is typed', () => {
  expect(searchBeers('orval')[0]).toMatchObject({ name: 'Orval', untappd: 851 })
  expect(names('trappist WESTVLETEREN 12')[0]).toBe('Trappist Westvleteren 12')
  expect(names('westvl 12')).toEqual(names('Westvleteren 12').slice(0, names('westvl 12').length))
  expect(names('boon gueuze mariage')).toEqual(names('Boon geuze Mariage'))
  expect(names('cuvee saint gilloise')).toContain('Cuvée Saint-Gilloise')
})
test('a number has to be the whole number', () => {
  expect(names('westvleteren 1')).not.toContain('Trappist Westvleteren 12')
})
test('nothing for too little or nonsense', () => {
  expect([names(''), names('a'), names('!?'), names('zzzzqqq')]).toEqual([[], [], [], []])
})
