// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { fail, redirect } from '@sveltejs/kit'
import { resolve } from '$app/paths'
import { addBottle, deleteBottle, getBottle, parseBottle, readValues, toValues } from '#lib/server/bottles.ts'
import { getDb } from '#lib/server/db.ts'
import { localToday } from '#lib/server/env.ts'
import { chosenPhoto, PHOTO_NOT_SAVED, trySavePhoto } from '#lib/server/photos.ts'
import type { Actions, PageServerLoad } from './$types'

/** An empty form, or with ?like=<id> one for another year or size of that beer. */
export const load: PageServerLoad = ({ url }) => {
  const like = getBottle(getDb(), Number(url.searchParams.get('like')), localToday())
  return {
    values: toValues(like && { ...like, count: 1, bottledYear: null, bestBefore: null, drinkBy: null, paid: null }),
  }
}

export const actions = {
  default: async ({ request }) => {
    const form = await request.formData()
    const values = readValues(form)
    const result = parseBottle(values)
    const { photo, error } = await chosenPhoto(form)
    if (!result.bottle || error) return fail(400, { values, errors: [...(result.errors ?? []), ...(error ? [error] : [])] })
    const db = getDb()
    const id = addBottle(db, result.bottle)
    if (photo && !(await trySavePhoto(db, id, photo))) {
      deleteBottle(db, id, localToday())
      return fail(500, { values, errors: [PHOTO_NOT_SAVED] })
    }
    redirect(303, resolve('/bottles/[id]', { id: String(id) }))
  },
} satisfies Actions
