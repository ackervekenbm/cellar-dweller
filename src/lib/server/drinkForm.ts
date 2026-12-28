// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { fail } from '@sveltejs/kit'
import { drinkOne, getBottle, rateDrunk, ratingSchema, undoDrink } from './bottles.ts'
import { getDb } from './db.ts'
import { localToday } from './env.ts'

export interface DrinkResult {
  message: string
  drunk?: number // can still be rated and undone
}

type Event = { request: Request }
const number = (form: FormData, name: string) => Number(form.get(name)) || 0

/** The form actions of every page with a "Drank one" button. */
export const drinkActions = {
  drink: async ({ request }: Event) => {
    const form = await request.formData()
    const db = getDb()
    const id = number(form, 'id')
    const drunk = drinkOne(db, id, number(form, 'seen'), localToday())
    const bottle = getBottle(db, id, localToday())
    if (!bottle) return { message: 'This page was out of date, so nothing was changed. That bottle is no longer there.' } satisfies DrinkResult
    // An earlier tap may have counted while its answer got lost, so never just ask for another tap.
    if (!drunk) {
      return {
        message: `This page was out of date, so nothing was changed. ${bottle.name}: ${bottle.count} left. If that is right, don't tap again.`,
      } satisfies DrinkResult
    }
    const left = bottle.count ? `${bottle.count} left.` : 'That was the last one.'
    return { message: `Cheers! ${bottle.name}: ${left}`, drunk } satisfies DrinkResult
  },
  rate: async ({ request }: Event) => {
    const form = await request.formData()
    const drunk = number(form, 'drunk')
    const rating = ratingSchema.safeParse({ rating: form.get('rating'), note: String(form.get('note') ?? '') })
    if (!rating.success) return fail(400, { message: 'A rating is 1 to 5, and a note has at most 500 characters.', drunk } satisfies DrinkResult)
    const saved = rateDrunk(getDb(), drunk, rating.data)
    return { message: saved ? 'Saved. You find it under Drunk.' : 'That one was already put back.' } satisfies DrinkResult
  },
  undo: async ({ request }: Event) => {
    const done = undoDrink(getDb(), number(await request.formData(), 'drunk'))
    return { message: done ? 'Put back.' : 'That was already put back.' } satisfies DrinkResult
  },
}
