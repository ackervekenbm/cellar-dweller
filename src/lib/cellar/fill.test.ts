// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from 'vitest'
import { allFilled, fillIn, filledIn, type Facts } from './fill.ts'

const typed: Facts = { name: 'grum', brewery: '', style: '', abv: '', sizeCl: '33', barcode: '' }
const wrong: Facts = { name: 'Old Grumbler', brewery: 'Voorbeeld', style: 'quadrupel', abv: '10' }

test('a found beer fills in what it knows, and leaves what was typed', () => {
  expect(fillIn(typed, wrong)).toEqual({ ...typed, ...wrong })
})
test('the next one takes the facts of the first out again', () => {
  const now = fillIn(typed, wrong)
  expect(fillIn(now, { name: 'Other' }, wrong)).toEqual({ ...typed, name: 'Other' })
  expect(fillIn({ ...now, style: 'my own words' }, { name: 'Other' }, wrong)).toMatchObject({ style: 'my own words', abv: '' })
})
test('what was typed stays, also when the first beer said the same', () => {
  const now = { ...typed, brewery: 'Voorbeeld' }
  const after = fillIn(now, wrong)
  const filled = filledIn(now, after)
  expect(filled).toEqual({ name: 'Old Grumbler', style: 'quadrupel', abv: '10' })
  expect(fillIn(after, { name: 'Other' }, filled)).toEqual({ ...now, name: 'Other' })
  // The same beer again: its facts are still the find's.
  expect(filledIn(after, fillIn(after, wrong, filled), filled)).toEqual(filled)
})
test('for another bottle, the facts of every earlier find go', () => {
  const scanned: Facts = { name: 'First', barcode: '54000000' }
  const now = { ...typed, ...scanned, brewery: 'typed', style: 'quadrupel' }
  expect(allFilled(now, [scanned, { name: 'Picked', style: 'quadrupel' }])).toEqual({ name: 'First', barcode: '54000000', style: 'quadrupel' })
})
