// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from 'vitest'
import { fillIn, type Facts } from './fill.ts'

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
