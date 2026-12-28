// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, test } from 'vitest'
import { drinkUntil, suggestAgeing, whenToDrink } from './ageing.ts'

const beer = { style: '', abv: 5, bestBefore: '2027-03-31', canAge: null, drinkBy: null }

test.each([
  ['gueuze', 6, true],
  ['Oude Geuze', null, true],
  ['Oude Gueuze', null, true],
  ['lambic', 5, true],
  ['lambiek', 5, true],
  ['kriek, barrel-aged beer', 6, true],
  ['quadrupel', 10, true],
  ['barley wine', 7, true],
  ['Imperial stout', null, true],
  ['Stout - Imperial / Double', null, true],
  ['Imperial Milk Stout', null, true],
  ['tripel', 8, true],
  ['tripel', 7.9, false],
  ['Double India Pale Ale', 9, false],
  ['NEIPA', 8.5, false],
  ['pilsner', 5, false],
  ['', null, false],
])('%s at %s%% keeps: %s', (style, abv, keeps) => {
  expect(suggestAgeing({ style, abv })).toBe(keeps)
})

describe('drink by', () => {
  test('is the date on the label for a fresh beer, three years later for one that keeps', () => {
    expect(drinkUntil(beer)).toBe('2027-03-31')
    expect(drinkUntil({ ...beer, style: 'gueuze' })).toBe('2030-03-31')
    expect(drinkUntil({ ...beer, style: 'gueuze', canAge: false })).toBe('2027-03-31')
    expect(drinkUntil({ ...beer, canAge: true })).toBe('2030-03-31')
  })
  test('a chosen date always wins, and no date stays no date', () => {
    expect(drinkUntil({ ...beer, style: 'gueuze', drinkBy: '2028-01-01' })).toBe('2028-01-01')
    expect(drinkUntil({ ...beer, bestBefore: null })).toBeNull()
  })
})

test('past, soon, later or unknown', () => {
  const when = (until: string | null) => whenToDrink(until, '2026-12-26')
  expect([when('2026-12-25'), when('2026-12-26'), when('2027-02-24'), when('2027-02-25'), when(null)]).toEqual([
    'past', 'soon', 'soon', 'later', 'unknown',
  ])
})
