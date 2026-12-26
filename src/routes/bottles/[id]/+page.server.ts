// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { error, redirect } from '@sveltejs/kit'
import { resolve } from '$app/paths'
import { deleteBottle, getBottle, listDrunk } from '#lib/server/bottles.ts'
import { getDb } from '#lib/server/db.ts'
import { drinkActions } from '#lib/server/drinkForm.ts'
import { localToday } from '#lib/server/env.ts'
import { photoVersion } from '#lib/server/photos.ts'
import type { Actions, PageServerLoad } from './$types'

export const load: PageServerLoad = ({ params }) => {
  const db = getDb()
  const bottle = getBottle(db, Number(params.id), localToday())
  if (!bottle) error(404, 'There is no such bottle. It may have been deleted.')
  return { bottle, photo: photoVersion(db, bottle), drunk: listDrunk(db, bottle.id) }
}

export const actions = {
  ...drinkActions,
  delete: ({ params }) => {
    deleteBottle(getDb(), Number(params.id), localToday())
    redirect(303, `${resolve('/bottles')}?deleted=${Number(params.id)}`)
  },
} satisfies Actions
