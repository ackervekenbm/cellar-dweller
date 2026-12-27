// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { getDb } from '#lib/server/db.ts'
import { drinkActions } from '#lib/server/drinkForm.ts'
import { localToday } from '#lib/server/env.ts'
import { listBottles, listDrunk } from '#lib/server/bottles.ts'
import { photoVersion } from '#lib/server/photos.ts'
import { styleOf } from '#lib/styles.ts'
import type { Actions, PageServerLoad } from './$types'

export const load: PageServerLoad = ({ cookies }) => {
  const db = getDb()
  const bottles = listBottles(db, localToday()).map((bottle) => ({ ...bottle, photo: photoVersion(db, bottle) }))
  return {
    bottles,
    // Only for a new user: a cellar can also be empty because everything in it was drunk.
    welcomeStyle: bottles.length || listDrunk(db).length ? null : styleOf(cookies.get('style')).id,
  }
}

export const actions = drinkActions satisfies Actions
