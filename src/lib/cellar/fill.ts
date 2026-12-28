// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

export const FILLED = ['name', 'brewery', 'style', 'abv', 'sizeCl', 'barcode'] as const
export type Facts = Partial<Record<(typeof FILLED)[number], string>>

/**
 * The form after a beer is found: its facts go in, and what was filled in from an earlier find (`before`) goes
 * out where the new one has nothing. What somebody typed stays, unless the new beer knows better.
 */
export const fillIn = (now: Facts, found: Facts, before: Facts = {}): Facts =>
  Object.fromEntries(FILLED.map((name) => [name, found[name] || (now[name] === before[name] ? '' : now[name])]))

/** What on the form came from any of these finds. */
export const allFilled = (now: Facts, finds: Facts[]): Facts =>
  Object.fromEntries(FILLED.filter((name) => finds.some((find) => find[name] === now[name])).map((name) => [name, now[name]]))

/** What of the form came from a find: what it changed, and what an earlier one (`before`) had put there. */
export const filledIn = (now: Facts, after: Facts, before: Facts = {}): Facts =>
  Object.fromEntries(FILLED.filter((name) => after[name] !== now[name] || now[name] === before[name]).map((name) => [name, after[name]]))
