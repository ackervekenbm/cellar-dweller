// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from 'vitest'
import { addDays, addYears, isDate, longDate, monthYear, today } from './dates.ts'

test('today is the date in the time zone, not in UTC', () => {
  const late = new Date('2026-12-26T23:30:00Z')
  expect(today('Europe/Brussels', late)).toBe('2026-12-27')
  expect(today('America/New_York', late)).toBe('2026-12-26')
})
test('days and years are added across their edges', () => {
  expect(addDays('2026-12-26', 60)).toBe('2027-02-24')
  expect(addYears('2026-03-31', 3)).toBe('2029-03-31')
  expect(addYears('2028-02-29', 3)).toBe('2031-02-28')
})
test('only days that exist are dates', () => {
  expect(isDate('2028-02-29')).toBe(true)
  for (const bad of ['2027-02-29', '2027-13-01', '27-01-01', '', '2027-1-1']) expect(isDate(bad)).toBe(false)
})
test('dates are written out', () => {
  expect(longDate('2026-12-26')).toBe('26 December 2026')
  expect(monthYear('2027-03-01')).toBe('March 2027')
})
