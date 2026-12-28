// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { error, fail, redirect } from '@sveltejs/kit'
import { resolve } from '$app/paths'
import { getBottle, parseBottle, readValues, toValues, updateBottle } from '#lib/server/bottles.ts'
import { getDb } from '#lib/server/db.ts'
import { localToday } from '#lib/server/env.ts'
import { chosenPhoto, PHOTO_NOT_SAVED, trySavePhoto } from '#lib/server/photos.ts'
import type { Actions, PageServerLoad } from './$types'

const find = (id: string) =>
  getBottle(getDb(), Number(id), localToday()) ?? error(404, 'There is no such bottle. It may have been deleted.')

export const load: PageServerLoad = ({ params }) => {
  const bottle = find(params.id)
  return { id: bottle.id, name: bottle.name, values: toValues(bottle) }
}

export const actions = {
  default: async ({ request, params }) => {
    const { id } = find(params.id)
    const form = await request.formData()
    const values = readValues(form)
    const seen = String(form.get('seen') ?? '')
    const result = parseBottle(values)
    const { photo, error } = await chosenPhoto(form)
    if (!result.bottle || error) return fail(400, { values, errors: [...(result.errors ?? []), ...(error ? [error] : [])], seen })
    const db = getDb()
    if (photo && !(await trySavePhoto(db, id, photo))) return fail(500, { values, errors: [PHOTO_NOT_SAVED], seen })
    updateBottle(db, id, result.bottle, seen ? Number(seen) : undefined)
    redirect(303, resolve('/bottles/[id]', { id: String(id) }))
  },
} satisfies Actions
