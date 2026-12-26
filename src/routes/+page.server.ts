// Copyright © 2026 Bram Van Den Ackerveken (https://github.com/ackervekenbm)
// SPDX-License-Identifier: AGPL-3.0-or-later

import { getDb } from '#lib/server/db.ts'
import { drinkActions } from '#lib/server/drinkForm.ts'
import { localToday } from '#lib/server/env.ts'
import { listBottles } from '#lib/server/bottles.ts'
import { photoVersion } from '#lib/server/photos.ts'
import type { Actions, PageServerLoad } from './$types'

export const load: PageServerLoad = () => {
  const db = getDb()
  return { bottles: listBottles(db, localToday()).map((bottle) => ({ ...bottle, photo: photoVersion(db, bottle) })) }
}

export const actions = drinkActions satisfies Actions
