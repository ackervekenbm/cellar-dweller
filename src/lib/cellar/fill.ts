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
