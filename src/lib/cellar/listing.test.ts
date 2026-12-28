// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from 'vitest'
import { bottlesIn } from './listing.ts'

test.each([
  ['Westvleteren 12 - 6 bottles', 6],
  ['12x bottles of West Vleteren 12 - Westie - WVL 12', 12],
  ['12 times Westvleteren 12 gold cap', 12],
  ['six pack Westvleteren 12', 6],
  ['Westvleteren 12, 6-pack', 6],
  ['Westvleteren 12 24-pack', 24],
  ['1x 3FONTEINEN Hommage 2019 25/02/2019', 1],
  ['3 x 75cl Cantillon Kriek', 3],
  ['Westvleteren 12 x6', 6],
  ['Sahtipaja Mead Seat, 7 bottles', 7],
  ['1 bottle (75cl) of CANTILLON FOU FOUNE 2022', 1],
  ['Westvleteren 12 x 6 bottles', 6],
  ['6 x Westvleteren 12 bottles', 6],
  ['Lot of 3 x Rochefort 8 bottles 33cl', 3],
  ['Orval, 12 bottle case', 12],
  ['6 btl Westvleteren 12', 6],
  ['Westvleteren 12 (6 bottle)', 6],
  // Nothing here says how many.
  ['Westvleteren 12 bottle', 1],
  ['Rochefort 10 btl', 1],
  ['3 Fonteinen Hommage 750ml 2015', 1],
  ['3 Fonteinen Hommage Batch #1 750ml 2007', 1],
  ['Trappist Westvleteren 12', 1],
  ['Tilquin Mure 16|17 4.1 UT', 1],
  ['Boon Oude Geuze 37.5Cl', 1],
  ['Orval x 33cl', 1],
  ['99 bottles of beer', 1],
])('%s: %i', (title, count) => {
  expect(bottlesIn(title)).toBe(count)
})
