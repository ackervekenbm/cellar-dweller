// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { fail, redirect } from '@sveltejs/kit'
import { resolve } from '$app/paths'
import { addBottle, deleteBottle, getBottle, parseBottle, readValues, toValues } from '#lib/server/bottles.ts'
import { getDb } from '#lib/server/db.ts'
import { localToday } from '#lib/server/env.ts'
import { chosenPhoto, PHOTO_NOT_SAVED, trySavePhoto } from '#lib/server/photos.ts'
import type { Actions, PageServerLoad } from './$types'

// The forms that added a bottle, with what was in them, and its id: when the answer got lost and the form is
// sent again, that must not add a second one.
// shortcut: a restart in between, or a field corrected before sending again, still adds a second entry; store the
// keys if that ever matters.
const added = new Map<string, number>()

/** An empty form, or with ?like=<id> one for another year or size of that beer. */
export const load: PageServerLoad = ({ url }) => {
  const like = getBottle(getDb(), Number(url.searchParams.get('like')), localToday())
  return {
    key: crypto.randomUUID(),
    values: toValues(like && { ...like, count: 1, barcode: '', bottledYear: null, bestBefore: null, drinkBy: null, paid: null }),
  }
}

export const actions = {
  default: async ({ request }) => {
    const form = await request.formData()
    const values = readValues(form)
    const key = String(form.get('key') ?? '').slice(0, 36)
    const result = parseBottle(values)
    const { photo, error } = await chosenPhoto(form)
    if (!result.bottle || error) return fail(400, { values, errors: [...(result.errors ?? []), ...(error ? [error] : [])], key })
    const db = getDb()
    const sent = `${key} ${JSON.stringify(result.bottle)}`
    const before = key && added.get(sent)
    const bottle = before && getBottle(db, before, localToday())
    if (bottle) {
      if (photo && !bottle.hasPhoto && !(await trySavePhoto(db, bottle.id, photo))) {
        return fail(500, { values, errors: [PHOTO_NOT_SAVED], key })
      }
      redirect(303, resolve('/bottles/[id]', { id: String(bottle.id) }))
    }
    const id = addBottle(db, result.bottle)
    if (key) added.set(sent, id)
    if (photo && !(await trySavePhoto(db, id, photo))) {
      deleteBottle(db, id, localToday())
      return fail(500, { values, errors: [PHOTO_NOT_SAVED], key })
    }
    redirect(303, resolve('/bottles/[id]', { id: String(id) }))
  },
} satisfies Actions
