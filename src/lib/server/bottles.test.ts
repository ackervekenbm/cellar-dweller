// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, test } from 'vitest'
import {
  addBottle, deleteBottle, deletedName, drinkOne, findByBarcode, getBottle, listBottles, listDrunk, parseBottle, purgeDeleted,
  rateDrunk, ratingSchema, restoreBottle, setWorth, toValues, undoDrink, updateBottle,
} from './bottles.ts'
import { setSetting } from './db.ts'
import { ownWorth } from './prices.ts'
import { madeUp, testDb } from './testing.ts'

const TODAY = '2026-12-26'
const values = toValues(madeUp)

test('the one to drink first comes first, one without a date last', () => {
  const db = testDb()
  addBottle(db, { ...madeUp, name: 'No date' })
  addBottle(db, { ...madeUp, name: 'Keeps', style: 'gueuze', bestBefore: '2026-11-01' })
  addBottle(db, { ...madeUp, name: 'Fresh', bestBefore: '2027-06-01' })
  addBottle(db, { ...madeUp, name: 'Late', bestBefore: '2026-12-01' })
  addBottle(db, { ...madeUp, name: 'Empty', bestBefore: '2026-01-01', count: 0 })
  expect(listBottles(db, TODAY).map((b) => [b.name, b.when])).toEqual([
    ['Late', 'past'], ['Fresh', 'later'], ['Keeps', 'later'], ['No date', 'unknown'],
  ])
})

describe('drinking one', () => {
  test('lowers the count once, however often an old page is tapped', () => {
    const db = testDb()
    const id = addBottle(db, madeUp)
    expect(drinkOne(db, id, 3, TODAY)).toBe(1)
    expect(drinkOne(db, id, 3, TODAY)).toBeNull()
    expect(getBottle(db, id, TODAY)?.count).toBe(2)
    expect(listDrunk(db)).toHaveLength(1)
  })
  test('never goes below none', () => {
    const db = testDb()
    const id = addBottle(db, { ...madeUp, count: 0 })
    expect(drinkOne(db, id, 0, TODAY)).toBeNull()
  })
  test('undo puts it back once', () => {
    const db = testDb()
    const id = addBottle(db, madeUp)
    const drunk = drinkOne(db, id, 3, TODAY)!
    expect(undoDrink(db, drunk)).toBe(true)
    expect(undoDrink(db, drunk)).toBe(false)
    expect(getBottle(db, id, TODAY)?.count).toBe(3)
    expect(listDrunk(db)).toEqual([])
  })
  test('a rating stays when the last bottle is gone', () => {
    const db = testDb()
    const id = addBottle(db, { ...madeUp, count: 1 })
    rateDrunk(db, drinkOne(db, id, 1, TODAY)!, { rating: 4, note: 'Lovely' })
    expect(listBottles(db, TODAY)).toEqual([])
    expect(listDrunk(db, id)).toMatchObject([{ name: 'Old Grumbler', rating: 4, note: 'Lovely', date: TODAY }])
  })
  test('a rating is 1 to 5 or left out', () => {
    expect(ratingSchema.parse({ rating: '', note: '' }).rating).toBeNull()
    expect(ratingSchema.parse({ rating: '5', note: '' }).rating).toBe(5)
    for (const rating of ['0.5', '6', '-1', 'x']) expect(ratingSchema.safeParse({ rating, note: '' }).success).toBe(false)
  })
})

test('a deleted entry can come back until it is removed for good', () => {
  const db = testDb()
  const id = addBottle(db, madeUp)
  drinkOne(db, id, 3, TODAY)
  deleteBottle(db, id, TODAY)
  expect([getBottle(db, id, TODAY), listBottles(db, TODAY), listDrunk(db)]).toEqual([null, [], []])
  purgeDeleted(db, '2026-12-27')
  expect(deletedName(db, id)).toBe('Old Grumbler')
  restoreBottle(db, id)
  expect(getBottle(db, id, TODAY)?.count).toBe(2)
  deleteBottle(db, id, TODAY)
  purgeDeleted(db, '2026-12-28')
  expect(deletedName(db, id)).toBeNull()
})

test('a bottle is special from the amount that is set', () => {
  const db = testDb()
  const id = addBottle(db, madeUp)
  const special = () => getBottle(db, id, TODAY)!.special
  expect(special()).toBe(false)
  setWorth(db, id, ownWorth(24.99, TODAY))
  expect(special()).toBe(false)
  setSetting(db, 'specialFrom', '20')
  expect(special()).toBe(true)
})

test('editing keeps what the form does not hold', () => {
  const db = testDb()
  const id = addBottle(db, madeUp)
  setWorth(db, id, ownWorth(30, TODAY))
  updateBottle(db, id, { ...madeUp, name: 'New name', canAge: false })
  expect(getBottle(db, id, TODAY)).toMatchObject({ name: 'New name', canAge: false, worth: { euros: 30 } })
})

test('a barcode finds the entry added last', () => {
  const db = testDb()
  addBottle(db, { ...madeUp, barcode: '12345678' })
  const last = addBottle(db, { ...madeUp, barcode: '12345678', name: 'Newer' })
  expect(findByBarcode(db, '12345678', TODAY)?.id).toBe(last)
  expect(findByBarcode(db, '87654321', TODAY)).toBeNull()
})

describe('the form', () => {
  test('what was stored comes back the same', () => {
    const full = {
      ...madeUp, sizeMl: 375, abv: 6.5, barcode: '54000000', untappd: 12, bottledYear: 2019, bestBefore: '2039-01-31',
      canAge: true, drinkBy: '2030-01-01', paid: 7.5,
    }
    expect(parseBottle(toValues(full)).bottle).toEqual(full)
    expect(parseBottle(values).bottle).toEqual(madeUp)
  })
  test('only a name and a count are needed, and a decimal comma is fine', () => {
    const empty = toValues(null)
    expect(parseBottle({ ...empty, name: 'X' }).bottle).toMatchObject({ count: 1, abv: null, bestBefore: null })
    expect(parseBottle({ ...empty, name: 'X', sizeCl: '37,5', abv: '6,2' }).bottle).toMatchObject({ sizeMl: 375, abv: 6.2 })
    expect(parseBottle({ ...empty, count: '' }).errors).toEqual([
      'Fill in the name of the beer.', 'Fill in how many bottles you have.',
    ])
  })
  test.each([
    ['abv', '99', 'Alcohol must be a number from 0 to 70.'],
    ['abv', 'strong', 'Alcohol must be a number from 0 to 70.'],
    ['count', '1.5', 'Number of bottles must be a whole number from 0 to 999.'],
    ['bestBefore', '2027-02-30', 'Best before is not a date that exists.'],
    ['drinkBy', '0026-06-30', 'Drink by needs a year from 1900 to 2100, in four digits.'],
    ['barcode', '12ab', 'A barcode has 8 to 14 digits.'],
    ['name', 'x'.repeat(121), 'Name can have at most 120 characters.'],
  ])('%s %s is refused in words', (field, value, message) => {
    expect(parseBottle({ ...values, [field]: value }).errors).toEqual([message])
  })
})
