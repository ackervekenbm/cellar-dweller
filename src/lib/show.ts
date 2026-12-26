// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { monthYear } from './cellar/dates.ts'
import type { Bottle } from './server/bottles.ts'

export const euros = (amount: number) =>
  new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(amount)

export const money = (amount: number, currency: 'EUR' | 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount)

/** "2019 · 37.5 cl · 2 left · Rack A" */
export const facts = ({ bottledYear, sizeMl, count, place }: Pick<Bottle, 'bottledYear' | 'sizeMl' | 'count' | 'place'>) =>
  [bottledYear, sizeMl && `${sizeMl / 10} cl`, `${count} left`, place].filter(Boolean).join(' · ')

/** When to drink it, in a few words. */
export function advice({ when, until, ages }: Pick<Bottle, 'when' | 'until' | 'ages'>): string {
  if (when === 'unknown' || !until) return 'No date yet'
  if (when === 'past') return `Past its date: ${monthYear(until)}`
  return when === 'later' && ages ? `Can wait until ${monthYear(until)}` : `Drink by ${monthYear(until)}`
}
