// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { error, fail, redirect } from '@sveltejs/kit'
import { resolve } from '$app/paths'
import { searchName } from '#lib/links.ts'
import { getBottle, setWorth } from '#lib/server/bottles.ts'
import { getDb } from '#lib/server/db.ts'
import { localToday } from '#lib/server/env.ts'
import { dollarRate, findPrices, ownWorth, pickedSchema, worthOf } from '#lib/server/prices.ts'
import type { Actions, PageServerLoad } from './$types'

const find = (id: string) =>
  getBottle(getDb(), Number(id), localToday()) ?? error(404, 'There is no such bottle. It may have been deleted.')

/** Only shows the page. Other sites are searched when somebody presses the button. */
export const load: PageServerLoad = ({ params }) => {
  const bottle = find(params.id)
  return { bottle, query: searchName(bottle) }
}

export const actions = {
  search: async ({ request, params }) => {
    find(params.id)
    const query = String((await request.formData()).get('q') ?? '').trim().slice(0, 120)
    if (!query) return fail(400, { query, message: 'Type what to search for.' })
    return { query, ...(await findPrices(query)) }
  },
  use: async ({ request, params }) => {
    const { id } = find(params.id)
    const picked = pickedSchema.safeParse(Object.fromEntries(await request.formData()))
    if (!picked.success) return fail(400, { message: 'Fill in how many bottles that price is for, from 1 to 999.' })
    let rate = 1
    if (picked.data.currency === 'USD') {
      try {
        rate = await dollarRate()
      } catch (cause) {
        console.error('No exchange rate:', cause instanceof Error ? cause.message : cause)
        return fail(502, { message: 'The exchange rate could not be looked up, so nothing was saved. Try again later, or type the value in euros.' })
      }
    }
    setWorth(getDb(), id, worthOf(picked.data, rate, localToday()))
    redirect(303, resolve('/bottles/[id]', { id: String(id) }))
  },
  own: async ({ request, params }) => {
    const { id } = find(params.id)
    const typed = String((await request.formData()).get('euros') ?? '').trim().replace(',', '.')
    const euros = Number(typed)
    if (!(euros >= 0 && euros <= 100_000)) return fail(400, { message: 'The value must be a number from 0 to 100000.' })
    setWorth(getDb(), id, typed ? ownWorth(euros, localToday()) : null)
    redirect(303, resolve('/bottles/[id]', { id: String(id) }))
  },
} satisfies Actions
