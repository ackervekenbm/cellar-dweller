// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { addDays, addYears } from './dates.ts'

const KEEPS = /lambie?[ck]|gu?eu[sz]e|kriek|quadrupel|quad\b|barley ?wine|gerstewijn|imperial.*stout|stout.*imperial|old ale/i
const FADES = /ipa\b|india pale ale|low.alcohol|non.alcoholic|smoothie|milkshake/i
const STRONG = 8 // % alcohol
const EXTRA_YEARS = 3
export const SOON_DAYS = 60

export interface Keeping {
  style: string
  abv: number | null
  bestBefore: string | null
  canAge: boolean | null // null: not chosen, so suggested
  drinkBy: string | null // null: not chosen, so suggested
}

/** Whether a beer like this usually gets better, or at least not worse, in a cellar. */
export function suggestAgeing({ style, abv }: Pick<Keeping, 'style' | 'abv'>): boolean {
  if (KEEPS.test(style)) return true
  return !FADES.test(style) && (abv ?? 0) >= STRONG
}

export const ages = (beer: Keeping) => beer.canAge ?? suggestAgeing(beer)

/** The date to drink it by: the chosen one, or else one that follows from the label. */
export function drinkUntil(beer: Keeping): string | null {
  if (beer.drinkBy || !beer.bestBefore) return beer.drinkBy
  return ages(beer) ? addYears(beer.bestBefore, EXTRA_YEARS) : beer.bestBefore
}

export type When = 'past' | 'soon' | 'later' | 'unknown'

export function whenToDrink(until: string | null, today: string): When {
  if (!until) return 'unknown'
  if (until < today) return 'past'
  return until <= addDays(today, SOON_DAYS) ? 'soon' : 'later'
}
